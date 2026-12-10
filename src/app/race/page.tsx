"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import PixelCat from "@/components/PixelCat";
import LondonSkyline, { Stars } from "@/components/LondonSkyline";
import FinishScreen, { ordinal } from "@/components/FinishScreen";
import { getCat } from "@/lib/cats";
import {
  addShake,
  createRace,
  FINISH,
  phaseDuration,
  playerRate,
  position,
  ROUNDS,
  standings,
  startCountdown,
  stepRace,
  type Phase,
  type Race,
} from "@/lib/game";
import { loadProfile } from "@/lib/profile";
import { getRoast, localRoast, playRoast, type RoastContext, type RoastEvent } from "@/lib/roast";
import { requestMotionPermission, requestWakeLock, startShakeDetector } from "@/lib/shake";
import { buzz, sfx, unlockAudio } from "@/lib/sound";
import { saveRaceResult } from "@/lib/supabase";

const STORM = Array.from({ length: 14 }, (_, i) => ({
  e: ["🐟", "😹", "💀"][i % 3],
  left: (i * 37) % 100,
  delay: ((i * 0.23) % 1.1).toFixed(2),
}));

const BG = { first: "#1e8a3c", mid: "#c98a00", last: "#b3261e", idle: "#0b0d2a" };

type EvState = {
  phase: Phase;
  step: number;
  pos: number;
  count: number;
  lastRoast: number;
  finished: boolean;
};

const freshEv = (): EvState => ({ phase: "ready", step: -1, pos: 0, count: -1, lastRoast: 0, finished: false });

export default function RacePage() {
  const raceRef = useRef<Race | null>(null);
  const evRef = useRef<EvState>(freshEv());
  const [now, setNow] = useState(0);
  const [caption, setCaption] = useState("Shake your phone like it owes you money.");
  const [motion, setMotion] = useState<"unknown" | "on" | "off">("unknown");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [, force] = useState(0);
  const stopShakeRef = useRef<(() => void) | null>(null);
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null);

  const newRace = useCallback(() => {
    const p = loadProfile();
    const cat = getCat(p.catId);
    raceRef.current = createRace(p.nickname || "Anon Cat Fan", cat, p.photoUrl);
    evRef.current = freshEv();
    setSaved("idle");
    force((n) => n + 1);
  }, []);

  useEffect(() => {
    newRace();
    return () => {
      stopShakeRef.current?.();
      void wakeRef.current?.release().catch(() => {});
      window.speechSynthesis?.cancel();
    };
  }, [newRace]);

  const roast = useCallback((event: RoastEvent, priority = false) => {
    const r = raceRef.current;
    if (!r) return;
    const t = performance.now();
    if (!priority && t - evRef.current.lastRoast < 4000) return;
    evRef.current.lastRoast = t;
    const me = r.racers[0];
    const order = standings(r);
    const ctx: RoastContext = {
      event,
      leader: order[0].isPlayer ? me.name : order[0].name,
      last: order[3].isPlayer ? `${me.name}'s ${me.cat.name}` : order[3].name,
      round: Math.floor(Math.max(0, r.step) / 2) + 1,
      nickname: me.name,
      catName: me.cat.name,
      position: position(r),
      speed: Number(playerRate(r, t).toFixed(1)),
      totalShakes: r.totalShakes,
    };
    const fast = event === "caught" || event === "last" || event === "start";
    void (fast ? Promise.resolve(localRoast(ctx)) : getRoast(ctx)).then((res) => {
      setCaption(res.text);
      playRoast(res);
    });
  }, []);

  const finish = useCallback(
    (r: Race) => {
      const rank = position(r);
      if (rank === 1) sfx.win();
      else sfx.lose();
      buzz(rank === 1 ? [100, 50, 100, 50, 300] : 400);
      roast(rank === 1 ? "win" : "lose", true);
      const me = r.racers[0];
      setSaved("saving");
      void saveRaceResult({
        nickname: me.name,
        cat_id: me.cat.id,
        cat_image_url: me.photoUrl?.startsWith("http") ? me.photoUrl : null,
        mode: "solo",
        finish_position: rank,
        total_shakes: r.totalShakes,
        top_speed: Number(r.topSpeed.toFixed(2)),
        finish_time_ms: Math.round(r.endTime - r.startTime),
      }).then((ok) => setSaved(ok ? "saved" : "offline"));
    },
    [roast],
  );

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const r = raceRef.current;
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      if (r && r.phase !== "ready" && !evRef.current.finished) {
        stepRace(r, t, dt);
        const ev = evRef.current;
        if (r.phase === "countdown") {
          const c = 3 - Math.floor((t - r.phaseStart) / 1000);
          if (c !== ev.count && c > 0) {
            ev.count = c;
            sfx.count();
          }
        }
        if (r.step !== ev.step) {
          if (r.phase === "shake") {
            sfx.go();
            buzz(120);
            if (r.step === 0) roast("start", true);
          } else if (r.phase === "look") {
            sfx.look();
            buzz([200, 80, 200]);
            roast("look");
          }
          ev.step = r.step;
        }
        if (r.phase === "shake" || r.phase === "look") {
          const pos = position(r);
          if (pos !== ev.pos && ev.pos !== 0) {
            if (pos === 4) {
              sfx.alarm();
              buzz([300, 100, 300]);
              roast("last", true);
            } else if (pos === 1) roast("lead");
          }
          ev.pos = pos;
          if (r.phase === "shake" && t - r.lastShake > 2500 && t - r.phaseStart > 2000) roast("idle");
          else if (t - ev.lastRoast > 7000) roast(pos === 1 ? "lead" : pos === 4 ? "last" : "mid");
        }
        if (r.phase === "finished") {
          ev.finished = true;
          finish(r);
        }
        ev.phase = r.phase;
        setNow(t);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [finish, roast]);

  const onShake = useCallback(() => {
    const r = raceRef.current;
    if (!r) return;
    const t = performance.now();
    const res = addShake(r, t);
    if (res === "move") {
      sfx.tick(playerRate(r, t));
      buzz(12);
    } else if (res === "caught") {
      sfx.caught();
      buzz([80, 40, 80]);
      roast("caught", true);
    }
  }, [roast]);

  const onShakeRef = useRef(onShake);
  useEffect(() => {
    onShakeRef.current = onShake;
  }, [onShake]);

  useEffect(() => {
    const keys = new Set([" ", "ArrowLeft", "ArrowRight", "a", "A", "d", "D"]);
    const onKey = (e: KeyboardEvent) => {
      if (!keys.has(e.key)) return;
      e.preventDefault();
      if (!e.repeat) onShakeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function enable() {
    unlockAudio();
    const ok = await requestMotionPermission();
    if (ok) {
      stopShakeRef.current?.();
      stopShakeRef.current = startShakeDetector(() => onShakeRef.current());
    }
    setMotion(ok ? "on" : "off");
    wakeRef.current = await requestWakeLock();
    go();
  }

  function go() {
    const r = raceRef.current;
    if (!r) return;
    startCountdown(r, performance.now());
    setNow(performance.now());
  }

  function rematch() {
    newRace();
    requestAnimationFrame(() => go());
  }

  const r = raceRef.current;
  if (!r) return <main className="night-sky flex-1" />;

  if (r.phase === "finished" && evRef.current.finished) return <FinishScreen race={r} saved={saved} onRematch={rematch} />;

  const pos = r.phase === "shake" || r.phase === "look" ? position(r) : 0;
  const bg = pos === 1 ? BG.first : pos === 4 ? BG.last : pos ? BG.mid : BG.idle;
  const order = standings(r);
  const lastId = order[order.length - 1].id;
  const remaining = Math.max(0, phaseDuration(r.phase) - (now - r.phaseStart));
  const frac = phaseDuration(r.phase) ? remaining / phaseDuration(r.phase) : 0;
  const round = Math.min(ROUNDS, Math.floor(Math.max(0, r.step) / 2) + 1);
  const me = r.racers[0];

  return (
    <main className="race-bg relative flex flex-col w-full max-w-md mx-auto min-h-dvh overflow-hidden select-none" style={{ backgroundColor: bg }}>
      {r.phase === "ready" && (
        <div className="absolute inset-0 z-50 night-sky flex flex-col items-center justify-center gap-6 px-6 text-center">
          <Stars />
          <PixelCat cat={me.cat} photoUrl={me.photoUrl} running size={110} />
          <h1 className="pixel-title text-[18px] mt-4 relative">Ready, {me.name}?</h1>
          <p className="text-[10px] leading-5 text-white/80 relative">
            SHAKE! = shake your phone (or tap) to run.
            <br />
            LOOK! = FREEZE. Move and you slide back.
            <br />3 rounds. Beat 3 bot cats.
          </p>
          <button type="button" className="nes-btn is-warning big-btn relative" onClick={enable}>
            ENABLE SHAKING
          </button>
          <Link href="/setup" className="text-[10px] text-white/60 relative">
            &lt; change cat
          </Link>
        </div>
      )}

      <header className="flex items-center justify-between px-3 pt-3 text-[10px] relative z-10">
        <span>
          ROUND {round}/{ROUNDS}
        </span>
        <span className="text-[20px]" style={{ textShadow: "2px 2px 0 #000" }}>
          {pos ? ordinal(pos) : ""}
        </span>
        <span>{r.totalShakes} shakes</span>
      </header>

      <div className="relative z-10 flex flex-col items-center px-3 pt-2 h-28">
        {r.phase === "countdown" ? (
          <span key={Math.ceil(remaining / 1000)} className="pixel-title text-[64px] pop-in">
            {Math.max(1, Math.ceil(remaining / 1000))}
          </span>
        ) : r.phase === "shake" ? (
          <span key={`s${r.step}`} className="pixel-title text-[48px] pop-in shake-x">
            SHAKE!
          </span>
        ) : r.phase === "look" ? (
          <span key={`l${r.step}`} className="pixel-title text-[48px] pop-in text-[#ffd200]">
            <span className="font-emoji">👀</span> LOOK!
          </span>
        ) : null}
        {(r.phase === "shake" || r.phase === "look") && (
          <div className="w-full h-3 mt-2 border-2 border-black bg-black/40">
            <div className="h-full bg-white" style={{ width: `${frac * 100}%` }} />
          </div>
        )}
        {r.phase === "look" && <p className="text-[10px] mt-2 blink">FREEZE! DON&apos;T MOVE!</p>}
      </div>

      <section className="relative z-10 mx-2 border-4 border-black bg-black/25">
        <LondonSkyline className="h-20 opacity-90" bus={false} />
        <div className="relative">
          {r.racers.map((x) => {
            const p = x.dist / FINISH;
            const running = r.phase === "shake" && now - x.lastMove < 250;
            const caught = now - x.caughtAt < 700;
            return (
              <div key={x.id} className={`lane ${x.isPlayer ? "bg-white/15" : ""}`}>
                <span className={`absolute left-1 top-1 text-[7px] z-10 ${x.isPlayer ? "text-[#ffd200]" : "text-white/80"}`}>
                  {x.isPlayer ? `YOU: ${x.name}` : x.name}
                </span>
                <div className="finish-line" />
                <div
                  className={`absolute bottom-1 ${caught ? "shake-x" : ""}`}
                  style={{ left: `calc((100% - 70px) * ${p.toFixed(4)})`, transition: x.isPlayer ? "left 120ms linear" : undefined }}
                >
                  <PixelCat cat={x.cat} photoUrl={x.photoUrl} running={running} size={52} />
                  {caught && <span className="font-emoji absolute -top-7 left-1 text-[20px]">😱</span>}
                </div>
                {r.phase === "look" && x.id === lastId && (
                  <div className="storm font-emoji">
                    {STORM.map((s, i) => (
                      <span key={i} style={{ left: `${s.left}%`, animationDelay: `${s.delay}s` }}>
                        {s.e}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="relative z-10 px-3 pt-4">
        <div className="nes-balloon from-left w-full text-black text-[10px]! leading-5 min-h-16 m-0!">
          <p>{caption}</p>
        </div>
      </div>

      <div className="relative z-10 mt-auto px-3 pb-4 pt-2 flex flex-col gap-2">
        <div className="flex justify-between text-[8px] text-white/80 px-1">
          <span>{motion === "on" ? "SHAKE SENSOR: ON" : motion === "off" ? "Laptop? Mash SPACE" : ""}</span>
          <span>TOP {r.topSpeed.toFixed(1)}/s</span>
        </div>
        <button
          type="button"
          className={`nes-btn ${r.phase === "look" ? "is-warning" : "is-primary"} big-btn tap-btn`}
          onPointerDown={(e) => {
            e.preventDefault();
            onShake();
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {r.phase === "look" ? "DON'T TAP!" : "TAP TO RUN"}
        </button>
      </div>
    </main>
  );
}
