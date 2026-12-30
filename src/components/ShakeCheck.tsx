"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCommentator } from "@/lib/commentator";
import { requestMotionPermission, startShakeDetector } from "@/lib/shake";

const NEED = 5;
const WINDOW_MS = 3000;
const MOTION_TIMEOUT_MS = 4000;
const AUTO_START_MS = 1500;
const LINE = "Nice shake! You're going to do a great job.";

type Mode = "detect" | "permission" | "motion" | "tap" | "keys";

function isTouch() {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

function needsPermission() {
  const D = typeof DeviceMotionEvent !== "undefined" ? (DeviceMotionEvent as unknown as { requestPermission?: unknown }) : null;
  return !!D && typeof D.requestPermission === "function";
}

function speak() {
  const c = getCommentator();
  c.stop();
  c.holdFor(3500);
}

export default function ShakeCheck({ onReady }: { onReady: (useMotion: boolean) => void }) {
  const [mode, setMode] = useState<Mode>("detect");
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const hits = useRef<number[]>([]);
  const doneRef = useRef(false);
  const choseTap = useRef(false); // the race must not ask for motion, or count it, after this choice
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  const finish = useCallback(() => {
    if (!doneRef.current) return;
    readyRef.current(!choseTap.current);
  }, []);

  const hit = useCallback(() => {
    if (doneRef.current) return;
    const t = performance.now();
    hits.current = [...hits.current.filter((h) => t - h < WINDOW_MS), t];
    setCount(hits.current.length);
    if (hits.current.length >= NEED) {
      doneRef.current = true;
      setDone(true);
      speak();
    }
  }, []);

  useEffect(() => {
    setMode(isTouch() ? (needsPermission() ? "permission" : "motion") : "keys");
  }, []);

  useEffect(() => {
    if (!done) return;
    const id = setTimeout(finish, AUTO_START_MS);
    return () => clearTimeout(id);
  }, [done, finish]);

  useEffect(() => {
    if (mode !== "motion") return;
    let seen = false;
    const mark = (e: DeviceMotionEvent) => {
      const a = e.acceleration ?? e.accelerationIncludingGravity;
      if (a && (Math.abs(a.x ?? 0) + Math.abs(a.y ?? 0) + Math.abs(a.z ?? 0)) > 0) seen = true;
    };
    window.addEventListener("devicemotion", mark);
    const stop = startShakeDetector(hit);
    const id = setTimeout(() => {
      if (!seen && !doneRef.current) {
        setBlocked(true);
        setMode("tap");
      }
    }, MOTION_TIMEOUT_MS);
    return () => {
      stop();
      clearTimeout(id);
      window.removeEventListener("devicemotion", mark);
    };
  }, [mode, hit]);

  useEffect(() => {
    if (mode !== "keys") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      e.preventDefault();
      if (e.repeat) return;
      hit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, hit]);

  async function allow() {
    const ok = await requestMotionPermission();
    setMode(ok ? "motion" : "tap");
    if (!ok) setBlocked(true);
  }

  const tappable = mode === "tap" || mode === "keys" || mode === "motion";
  const pct = Math.min(100, (count / NEED) * 100);
  const prompt =
    mode === "keys" ? "Mash SPACE to test" : mode === "tap" ? "Tap the screen to test" : mode === "permission" ? "Allow motion first" : "Shake your phone";

  return (
    <div
      className="shake-check fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-[#0d0e26]/95 p-5 text-white select-none touch-manipulation"
      data-testid="shake-check"
      onPointerDown={() => {
        if (!done && tappable && mode !== "motion") hit();
      }}
    >
      {done ? (
        <div className="flex flex-col items-center gap-5 text-center" data-testid="shake-success">
          <div className="shake-wink text-[clamp(96px,28vmin,200px)] leading-none" aria-hidden>
            😉
          </div>
          <p className="pixel-title text-[14px] leading-6 max-w-[18rem]">Nice shake! You&apos;re going to do a great job.</p>
          <button
            type="button"
            onClick={finish}
            className="rounded border-4 border-black bg-yellow-300 px-6 py-3 text-[12px] font-bold text-black shadow-[4px_4px_0_#000]"
          >
            START RACE ▶
          </button>
        </div>
      ) : (
        <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-lg border-4 border-black bg-[#1b1d45] p-6 text-center shadow-[6px_6px_0_#000]">
          <h2 className="pixel-title text-[16px] leading-7">Give it a shake to test!</h2>
          <p className="text-[11px] text-white/70" data-testid="shake-prompt">
            {prompt}
          </p>
          {blocked && <p className="text-[10px] text-yellow-300">Motion blocked? Tap the screen instead</p>}
          {mode === "permission" ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={allow}
              className="rounded border-4 border-black bg-yellow-300 px-5 py-3 text-[12px] font-bold text-black shadow-[4px_4px_0_#000]"
            >
              ENABLE MOTION
            </button>
          ) : (
            <div className="w-full" aria-label={`${count} of ${NEED}`} role="progressbar" aria-valuenow={count} aria-valuemax={NEED}>
              <div className="h-5 w-full overflow-hidden rounded border-2 border-black bg-black/40">
                <div className="h-full bg-[#dc241f] transition-[width] duration-150" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-[10px] text-white/60" data-testid="shake-count">
                {Math.min(count, NEED)} / {NEED}
              </p>
            </div>
          )}
          {(mode === "permission" || mode === "motion") && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                choseTap.current = true;
                setMode("tap");
              }}
              className="min-h-11 px-3 text-[11px] text-white underline"
            >
              Use tap instead
            </button>
          )}
        </div>
      )}
    </div>
  );
}
