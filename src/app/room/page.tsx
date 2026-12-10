"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import QRCode from "react-qr-code";
import { getSupabase } from "@/lib/supabase";
import {
  CAT_EMOJI,
  COUNTDOWN_MS,
  FALLBACK_EMOJI,
  MAX_PLAYERS,
  MIN_PLAYERS,
  RACE_MS,
  TARGET,
  phaseAt,
  randomCode,
  type Phase,
} from "./race";

type Player = { key: string; nickname: string; catEmoji: string; joinedAt: number };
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
  const [motionOn, setMotionOn] = useState(false);
  const [saved, setSaved] = useState(false);
  const [myKey, setMyKey] = useState("");
  const [joinedAt, setJoinedAt] = useState(0);

  const chRef = useRef<RealtimeChannel | null>(null);
  const me = useRef<Prog>({ progress: 0, shakes: 0, topSpeed: 0 });
  const lastCount = useRef(0);
  const recent = useRef<number[]>([]);
  const lastPenalty = useRef(0);
  const t0Ref = useRef<number | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search).get("code");
    const nick = localStorage.getItem("fcd:nickname") ?? "";
    const cat = localStorage.getItem("fcd:cat");
    /* eslint-disable react-hooks/set-state-in-effect */
    setMyKey(Math.random().toString(36).slice(2, 10));
    setJoinedAt(Date.now());
    if (qs) setCode(qs.toUpperCase().slice(0, 4));
    setNickname(nick);
    setCatEmoji((cat && CAT_EMOJI[cat]) || FALLBACK_EMOJI[Math.floor(Math.random() * FALLBACK_EMOJI.length)]);
    if (nick) setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const startRace = useCallback((start: number) => {
    me.current = { progress: 0, shakes: 0, topSpeed: 0 };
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
      .on("broadcast", { event: "start" }, ({ payload }) => startRace(payload.t0 as number))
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
  const racers = useMemo(() => players.slice(0, MAX_PLAYERS), [players]);
  const ph = t0 ? phaseAt(t0, now) : null;

  useEffect(() => {
    if (!t0) return;
    const tick = setInterval(() => setNow(Date.now()), 100);
    const send = setInterval(() => {
      if (Date.now() - t0 > RACE_MS + 1500) return;
      const snap = { ...me.current };
      setProgs((s) => ({ ...s, [myKey]: snap }));
      void chRef.current?.send({ type: "broadcast", event: "progress", payload: { key: myKey, ...snap } });
    }, 200);
    return () => {
      clearInterval(tick);
      clearInterval(send);
    };
  }, [t0, myKey]);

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

  const enableMotion = async () => {
    const DME = (typeof DeviceMotionEvent !== "undefined" ? DeviceMotionEvent : undefined) as unknown as
      | { requestPermission?: () => Promise<string> }
      | undefined;
    try {
      if (typeof DME?.requestPermission === "function" && (await DME.requestPermission()) !== "granted") return;
      setMotionOn(true);
    } catch {
      setError("Shake sensor unavailable, use the TAP button");
    }
  };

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
    void chRef.current?.send({ type: "broadcast", event: "start", payload: { t0: start } });
    startRace(start);
  };

  const ranking = useMemo(
    () =>
      racers
        .map((p) => ({ ...p, ...(progs[p.key] ?? { progress: 0, shakes: 0, topSpeed: 0 }) }))
        .sort((a, b) => b.progress - a.progress || b.shakes - a.shakes),
    [racers, progs],
  );

  const finished = !!t0 && now - t0 > RACE_MS + 1000;

  useEffect(() => {
    if (!finished || saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(true);
    const pos = ranking.findIndex((r) => r.key === myKey) + 1;
    void getSupabase()
      ?.from("race_results")
      .insert({
        nickname,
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
            {catEmoji} Let&apos;s go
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
                <div style={{ fontSize: 40 }}>{ranking[i].catEmoji}</div>
                <div style={{ fontSize: 12 }}>{ranking[i].nickname}</div>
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
              {r.catEmoji} {r.nickname}: {r.shakes} shakes, top {r.topSpeed}/s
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
                  {p.catEmoji}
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
        {!motionOn && (
          <button style={btn("#7fdbff")} onClick={enableMotion}>
            Enable shake sensor
          </button>
        )}
      </main>
    );
  }

  const n = racers.length;
  return (
    <main style={wrap}>
      <h1 style={{ margin: 0 }}>Room {code}</h1>
      {joinUrl && (
        <div style={{ ...box, padding: 12 }}>
          <QRCode value={joinUrl} size={160} />
        </div>
      )}
      <div style={{ fontSize: 10, wordBreak: "break-all" }}>{joinUrl}</div>
      <ul style={{ ...box, minWidth: 260, listStyle: "none" }}>
        {racers.map((p, i) => (
          <li key={p.key}>
            {p.catEmoji} {p.nickname} {i === 0 ? "(host)" : ""} {p.key === myKey ? "(you)" : ""}
          </li>
        ))}
      </ul>
      {!motionOn && (
        <button style={btn("#7fdbff")} onClick={enableMotion}>
          Enable shake sensor
        </button>
      )}
      {isHost ? (
        <>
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
