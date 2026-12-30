"use client";

import { playCallout, preloadCallouts } from "@/lib/callouts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import QRCode from "react-qr-code";
import DeviceGuide from "@/components/DeviceGuide";
import MemeFace from "@/components/MemeFace";
import { MEME_CATS, memeCat } from "@/lib/memeCats";
import { requestMotionPermission } from "@/lib/shake";
import { clampNickname, getSupabase } from "@/lib/supabase";
import {
  CAT_EMOJI,
  COUNTDOWN_MS,
  FALLBACK_EMOJI,
  MAX_PLAYERS,
  MIN_PLAYERS,
  LOOK_MS,
  RACE_MS,
  ROUNDS,
  SHAKE_MS,
  TARGET,
  phaseAt,
  randomCode,
  type Phase,
} from "./race";

type Player = { key: string; nickname: string; catEmoji: string; joinedAt: number; bot?: boolean };
const BOT_NAMES = ["Robo Whiskers", "Purr-3000", "Mecha Mittens", "Cyber Tabby"];
const BOT_EMOJI = MEME_CATS.slice(4).map((m) => m.img);
type Prog = { progress: number; shakes: number; topSpeed: number };

const box: React.CSSProperties = {
  border: "4px solid #000",
  boxShadow: "6px 6px 0 #000",
  background: "#fff",
  color: "#000",
  padding: 16,
  fontFamily: "inherit",
};
const btn = (bg: string, disabled = false): React.CSSProperties => ({
  ...box,
  padding: "12px 18px",
  background: disabled ? "#bbb" : bg,
  cursor: disabled ? "not-allowed" : "pointer",
  fontSize: 16,
});
const PHASE_BG: Record<Phase, string> = { countdown: "#ffb000", shake: "#2ecc40", look: "#ff4136", over: "#7fdbff" };

export default function RoomPage() {
  const [code, setCode] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [nickname, setNickname] = useState("");
  const [catEmoji, setCatEmoji] = useState("🐱");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [t0, setT0] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [progs, setProgs] = useState<Record<string, Prog>>({});
  const [penalty, setPenalty] = useState(false);
  const [motionOn, setMotionOn] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);
  const [myKey, setMyKey] = useState("");
  const [joinedAt, setJoinedAt] = useState(0);
  const [bots, setBots] = useState<Player[]>([]);

  const chRef = useRef<RealtimeChannel | null>(null);
  const me = useRef<Prog>({ progress: 0, shakes: 0, topSpeed: 0 });
  const lastCount = useRef(0);
  const recent = useRef<number[]>([]);
  const lastPenalty = useRef(0);
  const hostRef = useRef(false);
  const progsRef = useRef<Record<string, Prog>>({});
  const t0Ref = useRef<number | null>(null);
  const botsRef = useRef<Player[]>([]);
  const botSim = useRef<Record<string, Prog & { skill: number; caughtRound: number }>>({});

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search).get("code");
    const nick = localStorage.getItem("fcd:nickname") ?? "";
    const cat = localStorage.getItem("fcd:cat");
    /* eslint-disable react-hooks/set-state-in-effect */
    setMyKey(Math.random().toString(36).slice(2, 10));
    setJoinedAt(Date.now());
    if (qs) setCode(qs.toUpperCase().slice(0, 4));
    setNickname(nick);
    setCatEmoji(memeCat(cat)?.img || (cat && CAT_EMOJI[cat]) || FALLBACK_EMOJI[Math.floor(Math.random() * FALLBACK_EMOJI.length)]);
    if (nick) setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const startRace = useCallback((start: number) => {
    me.current = { progress: 0, shakes: 0, topSpeed: 0 };
    botSim.current = {};
    recent.current = [];
    t0Ref.current = start;
    setProgs({});
    setSaved(false);
    setT0(start);
  }, []);

  useEffect(() => {
    if (!code || !ready || !myKey) return;
    const sb = getSupabase();
    if (!sb) return;
    const ch = sb.channel(`room:${code}`, { config: { presence: { key: myKey }, broadcast: { self: false } } });
    chRef.current = ch;
    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState<{ nickname: string; catEmoji: string; joinedAt: number }>();
      const list = Object.entries(state)
        .map(([key, metas]) => ({
          key,
          nickname: metas[0].nickname,
          catEmoji: metas[0].catEmoji,
          joinedAt: metas[0].joinedAt,
        }))
        .sort((a, b) => a.joinedAt - b.joinedAt || a.key.localeCompare(b.key));
      setPlayers(list);
    })
      .on("broadcast", { event: "start" }, ({ payload }) => {
        if (Array.isArray(payload.bots)) setBots(payload.bots as Player[]);
        startRace(Date.now() + COUNTDOWN_MS); // from this device's clock: the host's may be set differently
      })
      .on("broadcast", { event: "bots" }, ({ payload }) => setBots((payload.bots as Player[]) ?? []))
      .on("broadcast", { event: "progress" }, ({ payload }) => {
        const p = payload as Prog & { key: string };
        setProgs((s) => ({ ...s, [p.key]: { progress: p.progress, shakes: p.shakes, topSpeed: p.topSpeed } }));
      })
      .on("broadcast", { event: "lobby" }, () => {
        t0Ref.current = null;
        setT0(null);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void ch.track({ nickname, catEmoji, joinedAt });
      });
    return () => {
      chRef.current = null;
      void sb.removeChannel(ch);
    };
  }, [code, ready, myKey, nickname, catEmoji, joinedAt, startRace]);

  const myIndex = players.findIndex((p) => p.key === myKey);
  const isHost = myIndex === 0;
  const full = myIndex >= MAX_PLAYERS;
  const racers = useMemo(() => [...players.slice(0, MAX_PLAYERS), ...bots], [players, bots]);
  useEffect(() => {
    botsRef.current = bots;
  }, [bots]);
  useEffect(() => {
    if (isHost && bots.length)
      void chRef.current?.send({ type: "broadcast", event: "bots", payload: { bots: botsRef.current } });
  }, [isHost, players.length, bots.length]);
  const ph = t0 ? phaseAt(t0, now) : null;

  useEffect(() => {
    if (!t0) return;
    const tick = setInterval(() => setNow(Date.now()), 100);
    const send = setInterval(() => {
      if (Date.now() - t0 > RACE_MS + 1500) return;
      const snap = { ...me.current };
      setProgs((s) => ({ ...s, [myKey]: snap }));
      void chRef.current?.send({ type: "broadcast", event: "progress", payload: { key: myKey, ...snap } });
      if (!hostRef.current || !botsRef.current.length) return;
      const nowT = Date.now();
      const { phase, round } = phaseAt(t0, nowT);
      const elapsed = Math.max(0, nowT - t0);
      const shakeSecs = Math.max(1, (Math.floor(elapsed / (SHAKE_MS + LOOK_MS)) * SHAKE_MS + Math.min(SHAKE_MS, elapsed % (SHAKE_MS + LOOK_MS))) / 1000);
      {
        const cur = progsRef.current;
        const humans = Object.entries(cur).filter(([k]) => !k.startsWith("bot-"));
        const avg = humans.length ? humans.reduce((a, [, v]) => a + v.shakes, 0) / humans.length : 0;
        const rate = elapsed > 2000 && avg > 0 ? avg / shakeSecs : 5;
        const next: Record<string, Prog> = {};
        for (const b of botsRef.current) {
          const sim = (botSim.current[b.key] ??= { progress: 0, shakes: 0, topSpeed: 0, skill: 0.85 + Math.random() * 0.3, caughtRound: 0 });
          if (phase === "shake") {
            const per = Math.min(10, rate * sim.skill * (0.6 + Math.random() * 0.8));
            const gain = Math.round(per * 0.2 + Math.random() - 0.5);
            sim.shakes += Math.max(0, gain);
            sim.progress = Math.min(TARGET, sim.progress + Math.max(0, gain));
            sim.topSpeed = Math.max(sim.topSpeed, Math.round(per));
          } else if (phase === "look" && sim.caughtRound !== round && Math.random() < 0.02) {
            sim.caughtRound = round;
            sim.progress *= 0.7;
          }
          const bs = { progress: sim.progress, shakes: sim.shakes, topSpeed: sim.topSpeed };
          next[b.key] = bs;
          void chRef.current?.send({ type: "broadcast", event: "progress", payload: { key: b.key, ...bs } });
        }
        setProgs((s) => ({ ...s, ...next }));
      }
    }, 200);
    return () => {
      clearInterval(tick);
      clearInterval(send);
    };
  }, [t0, myKey]);

  useEffect(() => {
    hostRef.current = isHost;
    progsRef.current = progs;
  }, [isHost, progs]);

  const registerShake = useCallback(() => {
    const start = t0Ref.current;
    if (!start) return;
    const t = Date.now();
    const { phase } = phaseAt(start, t);
    if (phase === "look") {
      if (t - lastPenalty.current > 1000) {
        lastPenalty.current = t;
        me.current.progress *= 0.7;
        setPenalty(true);
        setTimeout(() => setPenalty(false), 600);
      }
      return;
    }
    if (phase !== "shake") return;
    if (t - lastCount.current < 120) return;
    recent.current = recent.current.filter((x) => t - x < 1000);
    if (recent.current.length >= 10) return;
    lastCount.current = t;
    recent.current.push(t);
    me.current.shakes += 1;
    me.current.progress = Math.min(TARGET, me.current.progress + 1);
    me.current.topSpeed = Math.max(me.current.topSpeed, recent.current.length);
  }, []);

  useEffect(() => {
    if (!t0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || ![" ", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const { phase } = phaseAt(t0, Date.now());
      if (phase !== "shake" && phase !== "look") return;
      e.preventDefault();
      if (!e.repeat) registerShake();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [t0, registerShake]);

  useEffect(() => {
    if (!motionOn) return;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const mag = Math.sqrt((a.x ?? 0) ** 2 + (a.y ?? 0) ** 2 + (a.z ?? 0) ** 2);
      if (mag > 15) registerShake();
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [motionOn, registerShake]);

  const sensorControl = !motionOn && (
    <>
      <button style={btn("#7fdbff")} onClick={async () => setMotionOn(await requestMotionPermission())}>
        {motionOn === false ? "Retry shake sensor" : "Enable shake sensor"}
      </button>
      {motionOn === false && <p role="status">Motion unavailable. Use TAP during the race.</p>}
    </>
  );

  const createRoom = async () => {
    setError("");
    const sb = getSupabase();
    if (!sb) return setError("Supabase not configured");
    for (let i = 0; i < 5; i++) {
      const c = randomCode();
      const { error: e } = await sb.from("rooms").insert({ code: c, status: "lobby", max_players: MAX_PLAYERS });
      if (!e) {
        window.history.replaceState(null, "", `/room?code=${c}`);
        return setCode(c);
      }
    }
    setError("Could not create room, try again");
  };

  const hostStart = () => {
    const start = Date.now() + COUNTDOWN_MS;
    void getSupabase()?.from("rooms").update({ status: "racing" }).eq("code", code);
    void chRef.current?.send({ type: "broadcast", event: "start", payload: { t0: start, bots: botsRef.current } });
    startRace(start);
  };

  const fillBots = () => {
    const humans = players.slice(0, MAX_PLAYERS).length;
    const list = Array.from({ length: Math.max(0, 4 - humans) }, (_, i) => ({
      key: `bot-${i}`,
      nickname: BOT_NAMES[i],
      catEmoji: BOT_EMOJI[i],
      joinedAt: 0,
      bot: true,
    }));
    setBots(list);
    botsRef.current = list;
    void chRef.current?.send({ type: "broadcast", event: "bots", payload: { bots: list } });
  };

  const ranking = useMemo(
    () =>
      racers
        .map((p) => ({ ...p, ...(progs[p.key] ?? { progress: 0, shakes: 0, topSpeed: 0 }) }))
        .sort((a, b) => b.progress - a.progress || b.shakes - a.shakes),
    [racers, progs],
  );

  const finished = !!t0 && now - t0 > RACE_MS + 1000;
  const calloutKey = ph ? (ph.phase === "look" && ph.round < ROUNDS && ph.left < 1300 ? "round" : ph.phase) + ph.round : "";
  const lastCallout = useRef("");
  useEffect(() => {
    if (!ph || calloutKey === lastCallout.current) return;
    lastCallout.current = calloutKey;
    if (ph.phase === "countdown") preloadCallouts();
    else if (ph.phase === "shake") playCallout(ph.round === 1 ? "go" : "shake", undefined, ph.round);
    else if (ph.phase === "over") {
      const won = ranking[0]?.key === myKey;
      playCallout("finish", won ? () => playCallout("win") : undefined);
    } else if (calloutKey.startsWith("round")) playCallout("round", undefined, ph.round + 1);
    else playCallout("look", undefined, ph.round);
  }, [calloutKey, ph, ranking, myKey]);

  useEffect(() => {
    if (!finished || saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(true);
    const pos = ranking.findIndex((r) => r.key === myKey) + 1;
    void getSupabase()
      ?.from("race_results")
      .insert({
        nickname: clampNickname(nickname),
        mode: "multi",
        finish_position: pos || ranking.length,
        total_shakes: me.current.shakes,
        top_speed: me.current.topSpeed,
      })
      .then(() => undefined);
  }, [finished, saved, ranking, myKey, nickname]);

  const rematch = () => {
    t0Ref.current = null;
    setT0(null);
    if (isHost) void chRef.current?.send({ type: "broadcast", event: "lobby", payload: {} });
  };

  const joinUrl = typeof window !== "undefined" && code ? `${window.location.origin}/room?code=${code}` : "";
  const wrap: React.CSSProperties = {
    minHeight: "100vh",
    width: "100%",
    maxWidth: 1440,
    margin: "0 auto",
    boxSizing: "border-box",
    overflowX: "hidden",
    padding: 20,
    fontFamily: "inherit",
    background: ph && !finished ? PHASE_BG[ph.phase] : "#ffde59",
    transition: "background 0.2s",
    display: "flex",
    flexDirection: "column",
    gap: 16,
    alignItems: "center",
    color: "#000",
  };

  if (!ready)
    return (
      <main style={wrap}>
        <h1>Multiplayer Derby</h1>
        <div style={box}>
          <p>Your nickname:</p>
          <input
            value={nickname}
            maxLength={16}
            onChange={(e) => setNickname(e.target.value)}
            style={{ ...box, padding: 8, width: "100%", boxShadow: "none" }}
          />
          <button
            style={{ ...btn("#ff6ec7", !nickname.trim()), marginTop: 12 }}
            disabled={!nickname.trim()}
            onClick={() => {
              setNickname(nickname.trim());
              setReady(true);
            }}
          >
            <MemeFace v={catEmoji} size={22} /> Let&apos;s go
          </button>
        </div>
      </main>
    );

  if (!code)
    return (
      <main style={wrap}>
        <h1>Multiplayer Derby</h1>
        <button style={btn("#2ecc40")} onClick={createRoom}>
          Create room
        </button>
        <div style={{ ...box, display: "flex", gap: 8 }}>
          <input
            value={codeInput}
            placeholder="CODE"
            maxLength={4}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
            style={{ ...box, padding: 8, width: 110, boxShadow: "none" }}
          />
          <button
            style={btn("#7fdbff", codeInput.length !== 4)}
            disabled={codeInput.length !== 4}
            onClick={() => {
              window.history.replaceState(null, "", `/room?code=${codeInput}`);
              setCode(codeInput);
            }}
          >
            Join
          </button>
        </div>
        {error && <p style={{ ...box, background: "#ff4136" }}>{error}</p>}
      </main>
    );

  if (full)
    return (
      <main style={wrap}>
        <div style={box}>
          Room {code} is full (max {MAX_PLAYERS} cats).
        </div>
      </main>
    );

  if (finished)
    return (
      <main style={wrap}>
        <h1>Podium</h1>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
          {[1, 0, 2].map((i) =>
            ranking[i] ? (
              <div key={i} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 40 }}><MemeFace v={ranking[i].catEmoji} size={48} bob /></div>
                <div style={{ fontSize: 12 }}>
                  {ranking[i].nickname}
                  {ranking[i].bot ? " 🤖" : ""}
                </div>
                <div
                  style={{
                    ...box,
                    background: ["#ffd700", "#c0c0c0", "#cd7f32"][i],
                    height: [120, 90, 60][i],
                    width: 90,
                    fontSize: 28,
                  }}
                >
                  {i + 1}
                </div>
              </div>
            ) : null,
          )}
        </div>
        <ol style={{ ...box, minWidth: 280 }}>
          {ranking.map((r) => (
            <li key={r.key} style={{ fontWeight: r.key === myKey ? "bold" : undefined }}>
              <MemeFace v={r.catEmoji} size={22} /> {r.nickname}
              {r.bot ? " 🤖" : ""}: {r.shakes} shakes, top {r.topSpeed}/s
            </li>
          ))}
        </ol>
        <button style={btn("#ff6ec7")} onClick={rematch}>
          Rematch
        </button>
      </main>
    );

  if (ph) {
    const label =
      ph.phase === "countdown" ? "Get ready..." : ph.phase === "shake" ? "SHAKE!" : ph.phase === "look" ? "FREEZE!" : "Finish!";
    return (
      <main style={wrap}>
        <h1 style={{ fontSize: 32, margin: 0 }}>
          {label} {ph.left > 0 ? Math.ceil(ph.left / 1000) : ""}
        </h1>
        <div>Round {Math.max(1, ph.round)} / 3</div>
        {penalty && <div style={{ ...box, background: "#000", color: "#fff" }}>Caught! -30%</div>}
        <div style={{ ...box, width: "100%", maxWidth: 720, display: "flex", flexDirection: "column", gap: 6 }}>
          {racers.map((p) => {
            const pr = progs[p.key]?.progress ?? 0;
            const f = Math.min(1, pr / TARGET);
            return (
              <div key={p.key} style={{ position: "relative", height: 44, borderBottom: "3px dashed #000" }}>
                <span style={{ position: "absolute", left: 4, top: 2, fontSize: 10 }}>
                  {p.nickname}
                  {p.bot ? " 🤖" : ""}
                  {p.key === myKey ? " (you)" : ""}
                </span>
                <span style={{ position: "absolute", right: 0, top: 0, bottom: 0, borderLeft: "4px solid #000" }} />
                <span
                  style={{
                    position: "absolute",
                    left: `calc(${f * 100}% - ${f * 40}px)`,
                    bottom: 0,
                    fontSize: 30,
                    transition: "left 0.2s linear",
                  }}
                >
                  <MemeFace v={p.catEmoji} size={38} bob />
                </span>
              </div>
            );
          })}
        </div>
        <button
          onPointerDown={registerShake}
          style={{ ...btn("#ff6ec7"), width: 220, height: 160, fontSize: 32, touchAction: "manipulation" }}
        >
          TAP!
        </button>
        {sensorControl}
      </main>
    );
  }

  const n = racers.length;
  return (
    <main style={wrap}>
      <h1 style={{ margin: 0 }}>Room {code}</h1>
      <DeviceGuide />
      {joinUrl && (
        <div style={{ ...box, padding: 12 }}>
          <QRCode value={joinUrl} size={160} />
        </div>
      )}
      <div style={{ fontSize: 10, wordBreak: "break-all" }}>{joinUrl}</div>
      <div style={{ fontWeight: "bold" }}>
        {n} cat{n === 1 ? "" : "s"} in the lobby{bots.length ? ` (${n - bots.length} human, ${bots.length} 🤖)` : ""}
      </div>
      <ul style={{ ...box, minWidth: 260, listStyle: "none" }}>
        {racers.map((p, i) => (
          <li key={p.key}>
            <MemeFace v={p.catEmoji} size={22} /> {p.nickname} {p.bot ? "🤖" : ""} {i === 0 ? "(host)" : ""} {p.key === myKey ? "(you)" : ""}
          </li>
        ))}
      </ul>
      {sensorControl}
      {isHost ? (
        <>
          {players.length < 4 && bots.length === 0 && (
            <button style={btn("#ffb000")} onClick={fillBots}>
              🤖 Fill with computer cats
            </button>
          )}
          <button style={btn("#2ecc40", n < MIN_PLAYERS)} disabled={n < MIN_PLAYERS} onClick={hostStart}>
            START
          </button>
          {n < MIN_PLAYERS && (
            <div>
              Need 3 cats to race, currently {n}
            </div>
          )}
        </>
      ) : (
        <div>
          Waiting for host to start... ({n}/{MAX_PLAYERS})
        </div>
      )}
      {error && <p style={{ ...box, background: "#ff4136" }}>{error}</p>}
    </main>
  );
}
