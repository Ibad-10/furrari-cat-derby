"use client";

import confetti from "canvas-confetti";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import CommentatorCaption from "@/components/CommentatorCaption";
import PixelCat from "@/components/PixelCat";
import { AnimatedCat, PopIn, ScreenShake } from "@/components/fx";
import { Badge, GameButton, HudBar, Panel, ProgressLane } from "@/components/ui";
import DeviceGuide from "@/components/DeviceGuide";
import ShakeCheck from "@/components/ShakeCheck";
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
import { getCommentator, pickEvent, type CommentatorEvent } from "@/lib/commentator";
import { requestMotionPermission, requestWakeLock, startShakeDetector } from "@/lib/shake";
import { buzz, sfx, unlockAudio } from "@/lib/sound";
import { playCallout, preloadCallouts } from "@/lib/callouts";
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
  saidPos: number;
  finished: boolean;
  roundStep: number;
  crossAt: number;
  outroAt: number;
};

const LINE = 0.88;
const SLOWMO_MS = 800;
const OUTRO_MS = 2400;

function overshoot(finishedAt: number | null, t: number, crossAt: number) {
  if (finishedAt === null) return 0;
  let ms = Math.max(0, t - finishedAt);
  if (crossAt) ms -= 0.75 * Math.max(0, Math.min(t, crossAt + SLOWMO_MS) - Math.max(finishedAt, crossAt));
  return Math.min(1 - LINE, (ms / 1000) * 0.1);
}

function celebrate() {
  buzz([60, 30, 60]);
  confetti({ particleCount: 90, spread: 100, origin: { x: 0.85, y: 0.55 } });
  confetti({ particleCount: 40, angle: 120, spread: 60, origin: { x: 1, y: 0.6 } });
}

const freshEv = (): EvState => ({ phase: "ready", step: -1, pos: 0, count: -1, lastRoast: 0, saidPos: 0, finished: false, roundStep: -1, crossAt: 0, outroAt: 0 });

export default function RacePage() {
  const raceRef = useRef<Race | null>(null);
  const evRef = useRef<EvState>(freshEv());
  const [now, setNow] = useState(0);
  const [motion, setMotion] = useState<"unknown" | "on" | "off">("unknown");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [, force] = useState(0);
  const [checking, setChecking] = useState(false);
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
    getCommentator().prefetch("round_start", { you: raceRef.current?.racers[0].name, round: 1 });
    return () => {
      stopShakeRef.current?.();
      void wakeRef.current?.release().catch(() => {});
      getCommentator().stop();
    };
  }, [newRace]);

  const roast = useCallback((event?: CommentatorEvent) => {
    const r = raceRef.current;
    if (!r) return;
    const ev = evRef.current;
    const order = standings(r);
    const rank = position(r);
    const shakeRate = playerRate(r, performance.now());
    const ctx = {
      you: r.racers[0].name,
      leader: order[0].name,
      last: order[order.length - 1].name,
      players: order.length,
      round: Math.floor(Math.max(0, r.step) / 2) + 1,
      shakeRate,
    };
    const commentator = getCommentator();
    if (event === "look") commentator.prefetch(pickEvent(shakeRate, rank, rank, order.length), ctx);
    else if (!event) commentator.prefetch("look", ctx);
    if (commentator.say(event ?? pickEvent(shakeRate, rank, ev.saidPos || null, order.length), ctx)) ev.saidPos = rank;
  }, []);

  const finish = useCallback(
    (r: Race) => {
      const rank = position(r);
      if (rank === 1) sfx.win();
      else sfx.lose();
      buzz(rank === 1 ? [100, 50, 100, 50, 300] : 400);
      roast(rank === 1 ? "finish_win" : "finish_lose");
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
            playCallout(r.step === 0 ? "go" : "shake", undefined, Math.floor(r.step / 2) + 1);
          } else if (r.phase === "look") {
            sfx.look();
            buzz([200, 80, 200]);
            playCallout("look", undefined, Math.floor(r.step / 2) + 1);
            roast("look");
          }
          ev.step = r.step;
        }
        if (r.phase === "look" && r.step < ROUNDS * 2 - 1 && ev.roundStep !== r.step && t - r.phaseStart > phaseDuration("look") - 1300) {
          ev.roundStep = r.step;
          playCallout("round", undefined, Math.floor(r.step / 2) + 2); // the next round
        }
        if (!ev.crossAt && r.racers.some((x) => x.finishedAt !== null)) {
          ev.crossAt = t;
          celebrate();
          if (r.phase !== "finished") playCallout("finish");
        }
        if (r.phase === "shake" || r.phase === "look") {
          const pos = position(r);
          if (pos !== ev.pos && ev.pos !== 0) {
            if (pos === 4) {
              sfx.alarm();
              buzz([300, 100, 300]);
            }
          }
          ev.pos = pos;
          if (r.phase === "shake" && t - ev.lastRoast > 500) {
            ev.lastRoast = t;
            roast();
          }
        }
        if (r.phase === "finished" && !ev.outroAt) {
          ev.outroAt = t;
          if (!ev.crossAt) {
            ev.crossAt = t;
            celebrate();
          }
          const won = position(r) === 1;
          playCallout("finish", won ? () => playCallout("win") : undefined);
        }
        if (ev.outroAt && t - ev.outroAt > OUTRO_MS) {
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
    }
  }, []);

  const onShakeRef = useRef(onShake);
  useEffect(() => {
    onShakeRef.current = onShake;
  }, [onShake]);

  useEffect(() => {
    const keys = new Set([" ", "ArrowLeft", "ArrowRight", "a", "A", "d", "D"]);
    const onKey = (e: KeyboardEvent) => {
      const phase = raceRef.current?.phase;
      if (phase !== "shake" && phase !== "look") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!keys.has(e.key)) return;
      e.preventDefault();
      if (!e.repeat) onShakeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function enable(useMotion: boolean) {
    unlockAudio();
    getCommentator().unlock();
    const ok = useMotion && (await requestMotionPermission());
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
    preloadCallouts();
    startCountdown(r, performance.now());
    roast("round_start");
    setNow(performance.now());
  }

  function rematch() {
    newRace();
    requestAnimationFrame(() => go());
  }

  const r = raceRef.current;
  if (!r) return <main className="night-sky flex-1" />;

  if (r.phase === "finished" && evRef.current.finished)
    return (
      <>
        <CommentatorCaption />
        <FinishScreen race={r} saved={saved} onRematch={rematch} />
      </>
    );

  const pos = r.phase === "shake" || r.phase === "look" ? position(r) : 0;
  const bg = pos === 1 ? BG.first : pos === 4 ? BG.last : pos ? BG.mid : BG.idle;
  const order = standings(r);
  const lastId = order[order.length - 1].id;
  const remaining = Math.max(0, phaseDuration(r.phase) - (now - r.phaseStart));
  const frac = phaseDuration(r.phase) ? remaining / phaseDuration(r.phase) : 0;
  const round = Math.min(ROUNDS, Math.floor(Math.max(0, r.step) / 2) + 1);
  const me = r.racers[0];
  const ev = evRef.current;
  const visT = ev.outroAt ? Math.min(now, ev.outroAt + SLOWMO_MS) : now;
  const slowmo = !!ev.crossAt && now - ev.crossAt < SLOWMO_MS;
  const showFinish = !!ev.crossAt && (now - ev.crossAt < 1800 || !!ev.outroAt);

  const speed = r.phase === "shake" ? playerRate(r, now) : 0;
  const phaseName = r.phase === "shake" ? "SHAKE" : r.phase === "look" ? "LOOK" : r.phase === "countdown" ? "READY" : "GRID";
  const meMoving = r.phase === "shake" && now - me.lastMove < 250;

  return (
    <main
      className="race-bg relative flex flex-col w-full max-w-md mx-auto min-h-dvh overflow-hidden select-none"
      style={{ background: `linear-gradient(180deg, ${bg} 0%, #0b0d2a 60%)` }}
    >
      <CommentatorCaption />
      {showFinish && (
        <>
          <div key={`x${ev.crossAt}`} className="phase-flash" style={{ background: "#fff" }} aria-hidden />
          <div className="pointer-events-none absolute inset-x-0 top-1/3 z-40 flex justify-center">
            <PopIn key={`fb${ev.crossAt}`} from={3}>
              <span className="callout text-[56px] text-white">🏁 FINISH!</span>
            </PopIn>
          </div>
        </>
      )}
      {(r.phase === "shake" || r.phase === "look") && (
        <div key={`f${r.step}`} className="phase-flash" style={{ background: r.phase === "shake" ? "#dc241f" : "#ffd200" }} aria-hidden />
      )}
      {r.phase === "ready" && (
        <div className="absolute inset-0 z-50 night-sky flex flex-col items-center justify-center gap-6 px-5 text-center">
          <Stars />
          <DeviceGuide className="w-full" />
          <AnimatedCat cat={me.cat} photoUrl={me.photoUrl} size={110} mode="bounce" />
          <h1 className="pixel-title text-[18px] mt-2 relative">READY, {me.name.toUpperCase()}?</h1>
          <Panel title="HOW TO PLAY" className="relative w-full text-left hidden md:block">
            <ul className="flex flex-col gap-3 text-[9px] leading-4">
              <li>
                <Badge bg="#dc241f" fg="#fff">SHAKE!</Badge> shake your phone (or tap) to run.
              </li>
              <li>
                <Badge>LOOK!</Badge> FREEZE. Move and you slide back.
              </li>
              <li className="text-white/70">{ROUNDS} rounds. Beat 3 bot cats.</li>
            </ul>
          </Panel>
          <div className="relative w-full">
            <GameButton color="gold" size="lg" onClick={() => setChecking(true)} wiggle>
              START ENGINES ▶
            </GameButton>
          </div>
          <Link href="/setup" className="text-[10px] text-white/60 relative">
            &lt; CHANGE CAT
          </Link>
        </div>
      )}

      {checking && (
        <ShakeCheck
          onReady={(useMotion) => {
            setChecking(false);
            void enable(useMotion);
          }}
        />
      )}

      <div className="hidden md:contents"><HudBar round={round} rounds={ROUNDS} phase={phaseName} pos={pos} speed={speed} /></div>

      {(r.phase === "shake" || r.phase === "look" || r.phase === "countdown") && (
        <div
          className="md:hidden absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 px-6 text-center pointer-events-none"
          style={{ background: r.phase === "shake" ? "#12a84a" : r.phase === "look" ? "#d91e1e" : "#0b0d2a" }}
        >
          <p className="text-[12px] text-white/80">ROUND {round}/{ROUNDS}</p>
          <span className="callout text-[64px] leading-none text-white">
            {r.phase === "countdown" ? Math.max(1, Math.ceil(remaining / 1000)) : r.phase === "shake" ? "SHAKE!" : "STOP!"}
          </span>
          <PixelCat cat={me.cat} photoUrl={me.photoUrl} running={meMoving} size={96} />
          {pos > 0 && (
            <p className="text-[12px] text-white">
              {ordinal(pos)} / {r.racers.length}
            </p>
          )}
        </div>
      )}
      <div className="relative z-10 hidden md:flex flex-col items-center justify-center px-3 pt-2 h-32">
        {r.phase === "countdown" ? (
          <PopIn key={Math.ceil(remaining / 1000)} from={2.6}>
            <span className="callout text-[72px] text-[#ffd200]">{Math.max(1, Math.ceil(remaining / 1000))}</span>
          </PopIn>
        ) : r.phase === "shake" ? (
          <PopIn key={`s${r.step}`} from={3}>
            <span className="callout text-[50px] text-white shake-x inline-block">SHAKE!</span>
          </PopIn>
        ) : r.phase === "look" ? (
          <PopIn key={`l${r.step}`} from={3}>
            <span className="callout text-[46px] text-[#ffd200]">
              <span className="font-emoji">👀</span> LOOK!
            </span>
          </PopIn>
        ) : null}
        {(r.phase === "shake" || r.phase === "look") && (
          <div className="timer-bar w-full mt-3">
            <i style={{ width: `${frac * 100}%`, background: r.phase === "shake" ? "#b6ff3b" : "#ffd200" }} />
          </div>
        )}
        {r.phase === "look" && <p className="text-[10px] mt-2 blink">FREEZE! DON&apos;T MOVE!</p>}
      </div>

      <ScreenShake active={meMoving || slowmo} intensity={slowmo ? 4 : 2} className="relative z-10 mx-2 hidden md:block">
        <section className={`track has-line ${slowmo ? "slowmo" : ""}`}>
          <LondonSkyline className="h-16 opacity-90" bus={false} />
          <div className="relative">
            <div className="finish-stripe" style={{ left: `calc(20px + (100% - 94px) * ${LINE} + 54px)` }} aria-hidden />
            {r.racers.map((x, i) => {
              const over = overshoot(x.finishedAt, visT, ev.crossAt);
              const running = (r.phase === "shake" && now - x.lastMove < 250) || (over > 0 && over < 1 - LINE && visT === now);
              const caught = now - x.caughtAt < 700;
              const rank = pos ? order.findIndex((o) => o.id === x.id) + 1 : 0;
              return (
                <ProgressLane
                  key={x.id}
                  n={i + 1}
                  progress={(x.dist / FINISH) * LINE + over}
                  me={x.isPlayer}
                  moving={running}
                  rank={rank}
                  label={x.isPlayer ? `YOU: ${x.name}` : x.name}
                  overlay={
                    r.phase === "look" && x.id === lastId ? (
                      <div className="storm font-emoji">
                        {STORM.map((s, j) => (
                          <span key={j} style={{ left: `${s.left}%`, animationDelay: `${s.delay}s` }}>
                            {s.e}
                          </span>
                        ))}
                      </div>
                    ) : null
                  }
                >
                  <div className={`relative ${caught ? "shake-x" : ""}`}>
                    {running && (!x.isPlayer || speed > 2.5) && <span className="speed-lines" aria-hidden />}
                    <PixelCat cat={x.cat} photoUrl={x.photoUrl} running={running} size={52} />
                    {caught && <span className="font-emoji absolute -top-7 left-1 text-[20px]">😱</span>}
                  </div>
                </ProgressLane>
              );
            })}
          </div>
        </section>
      </ScreenShake>

      <div className="relative z-30 mt-auto px-3 pb-5 pt-3 flex flex-col gap-2">
        <div className="hidden md:flex justify-between text-[8px] text-white/80 px-1">
          <span>{motion === "on" ? "SHAKE SENSOR: ON" : motion === "off" ? "NO SENSOR: TAP!" : ""}</span>
          <span>
            {r.totalShakes} SHAKES · TOP {r.topSpeed.toFixed(1)}/s
          </span>
        </div>
        <button
          type="button"
          className="pixel-btn tap-btn active:translate-x-[6px] active:translate-y-[6px] active:shadow-none!"
          style={r.phase === "look" ? { background: "#ffd200", color: "#000" } : { background: "#0019a8", color: "#fff" }}
          onPointerDown={(e) => {
            e.preventDefault();
            onShake();
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {r.phase === "look" ? "FREEZE!" : "TAP TO RUN"}
        </button>
      </div>
    </main>
  );
}
