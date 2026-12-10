"use client";

import confetti from "canvas-confetti";
import { motion } from "motion/react";
import { useEffect } from "react";
import PixelCat from "./PixelCat";
import { Stars } from "./LondonSkyline";
import { AnimatedCat, PopIn } from "./fx";
import { GameButton, Panel } from "./ui";
import { standings, type Race } from "@/lib/game";

export function ordinal(n: number) {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
}

const VERDICT = [
  "",
  "Champion of London! Drinks are on you.",
  "So close. Silver, like the Jubilee line.",
  "Bronze. Respectable. Like a Greggs sausage roll.",
  "Wooden spoon. Even the Northern Line Cat feels sorry for you.",
];

const PODIUM_BG = ["", "#ffd200", "#c0c0c0", "#cd7f32"];

export default function FinishScreen({
  race,
  saved,
  onRematch,
}: {
  race: Race;
  saved: "idle" | "saving" | "saved" | "offline";
  onRematch: () => void;
}) {
  const order = standings(race);
  const rank = order.findIndex((r) => r.isPlayer) + 1;
  const elapsed = ((race.endTime - race.startTime) / 1000).toFixed(1);

  useEffect(() => {
    if (rank === 1) {
      const end = Date.now() + 2500;
      const frame = () => {
        confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 } });
        confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 } });
        if (Date.now() < end) requestAnimationFrame(frame);
      };
      frame();
    } else {
      confetti({ particleCount: rank === 4 ? 30 : 80, spread: 90, origin: { y: 0.4 }, colors: rank === 4 ? ["#8b5a2b", "#555"] : undefined });
    }
  }, [rank]);

  const podium = [order[1], order[0], order[2]];
  const heights = [96, 136, 68];
  const places = [2, 1, 3];

  return (
    <main className="night-sky relative flex flex-col flex-1 w-full max-w-md mx-auto px-4 py-6 gap-5 min-h-dvh overflow-hidden">
      <Stars />
      <div className="relative z-10 flex items-center justify-center gap-3">
        <span className="flag-wave" aria-hidden />
        <span className="text-[9px] text-white/70">RACE OVER</span>
        <span className="flag-wave" aria-hidden />
      </div>
      <PopIn className="relative z-10">
        <h1 className="callout text-center text-[30px]" style={{ color: rank === 1 ? "#ffd200" : "#fff" }}>
          {rank === 1 ? "YOU WIN!" : `${ordinal(rank).toUpperCase()} PLACE`}
        </h1>
      </PopIn>
      <p className="relative z-10 text-center text-[10px] leading-5 text-white/80">{VERDICT[rank]}</p>

      <div className="relative z-10 flex items-end justify-center gap-2 mt-8">
        {podium.map((r, i) => {
          const place = places[i];
          const delay = (3 - place) * 0.35;
          return (
            <div key={r.id} className="flex flex-col items-center" style={{ width: 108 }}>
              <motion.div
                className="flex flex-col items-center w-full"
                initial={{ y: -60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 10, delay: delay + 0.45 }}
              >
                {place === 1 ? (
                  <AnimatedCat cat={r.cat} photoUrl={r.photoUrl} size={72} mode="bounce" />
                ) : (
                  <PixelCat cat={r.cat} photoUrl={r.photoUrl} size={54} />
                )}
                <span className={`text-[8px] mt-3 mb-1 text-center truncate w-full ${r.isPlayer ? "text-[#ffd200]" : ""}`}>
                  {r.isPlayer ? "YOU" : r.name}
                </span>
              </motion.div>
              <motion.div
                className="podium-block w-full"
                style={{ background: PODIUM_BG[place] }}
                initial={{ height: 0 }}
                animate={{ height: heights[i] }}
                transition={{ type: "spring", stiffness: 160, damping: 11, delay }}
              >
                {place}
              </motion.div>
            </div>
          );
        })}
      </div>

      {rank === 4 && (
        <p className="relative z-10 text-center text-[10px]">
          <span className="font-emoji text-[24px]">🥄</span> 4TH: YOU
        </p>
      )}

      <div className="relative z-10 grid grid-cols-2 gap-4 mt-3">
        <Stat label="RANK" value={ordinal(rank).toUpperCase()} color="#ffd200" delay={1.3} />
        <Stat label="SHAKES" value={String(race.totalShakes)} color="#b6ff3b" delay={1.4} />
        <Stat label="TOP SPEED" value={`${race.topSpeed.toFixed(1)}/s`} color="#ff8fd0" delay={1.5} />
        <Stat label="TIME" value={`${elapsed}s`} color="#7fd4ff" delay={1.6} />
      </div>
      {race.caught > 0 && <p className="relative z-10 text-[8px] text-[#e76e55] text-center">CAUGHT MOVING DURING LOOK: {race.caught}x</p>}
      <p className="relative z-10 text-[8px] text-white/50 text-center min-h-3">
        {saved === "saving" ? "SAVING TO LEADERBOARD..." : saved === "saved" ? "SAVED TO THE LEADERBOARD!" : saved === "offline" ? "OFFLINE MODE: RESULT NOT SAVED." : ""}
      </p>

      <div className="relative z-10 flex flex-col gap-4 pb-4">
        <GameButton color="red" size="lg" onClick={onRematch} wiggle>
          ↻ REMATCH
        </GameButton>
        <GameButton color="white" href="/">
          HOME
        </GameButton>
      </div>
    </main>
  );
}

function Stat({ label, value, color, delay }: { label: string; value: string; color: string; delay: number }) {
  return (
    <PopIn delay={delay}>
      <Panel title={label} className="text-center pt-5!">
        <span className="text-[16px]" style={{ color }}>
          {value}
        </span>
      </Panel>
    </PopIn>
  );
}
