"use client";

import Link from "next/link";
import confetti from "canvas-confetti";
import { useEffect } from "react";
import PixelCat from "./PixelCat";
import { Stars } from "./LondonSkyline";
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
    <main className="night-sky relative flex flex-col flex-1 w-full max-w-md mx-auto px-4 py-6 gap-5 min-h-dvh">
      <Stars />
      <h1 className="pixel-title relative z-10 text-center text-[28px] pop-in" style={{ color: rank === 1 ? "#ffd200" : "#fff" }}>
        {rank === 1 ? "YOU WIN!" : `${ordinal(rank).toUpperCase()} PLACE`}
      </h1>
      <p className="relative z-10 text-center text-[10px] leading-5 text-white/80">{VERDICT[rank]}</p>

      <div className="relative z-10 flex items-end justify-center gap-2 mt-6">
        {podium.map((r, i) => (
          <div key={r.id} className="flex flex-col items-center" style={{ width: 108 }}>
            <PixelCat cat={r.cat} photoUrl={r.photoUrl} size={places[i] === 1 ? 72 : 56} running={places[i] === 1} />
            <span className={`text-[8px] mt-3 mb-1 text-center truncate w-full ${r.isPlayer ? "text-[#ffd200]" : ""}`}>
              {r.isPlayer ? "YOU" : r.name}
            </span>
            <div
              className="w-full flex items-start justify-center pt-2 text-[20px] border-4 border-black"
              style={{
                height: heights[i],
                background: places[i] === 1 ? "#ffd200" : places[i] === 2 ? "#c0c0c0" : "#cd7f32",
                color: "#000",
              }}
            >
              {places[i]}
            </div>
          </div>
        ))}
      </div>

      {rank === 4 && (
        <p className="relative z-10 text-center text-[10px]">
          <span className="font-emoji text-[24px]">🥄</span> 4th: {order[3].name === race.racers[0].name ? "you" : order[3].name}
        </p>
      )}

      <div className="relative z-10 nes-container is-dark with-title">
        <p className="title text-[10px]">YOUR STATS</p>
        <div className="grid grid-cols-2 gap-4 text-center">
          <Stat label="RANK" value={ordinal(rank)} />
          <Stat label="SHAKES" value={String(race.totalShakes)} />
          <Stat label="TOP SPEED" value={`${race.topSpeed.toFixed(1)}/s`} />
          <Stat label="TIME" value={`${elapsed}s`} />
        </div>
        {race.caught > 0 && (
          <p className="text-[8px] text-[#e76e55] mt-3 text-center">Caught moving during LOOK: {race.caught}x</p>
        )}
        <p className="text-[8px] text-white/50 mt-3 text-center">
          {saved === "saving" ? "Saving to leaderboard..." : saved === "saved" ? "Saved to the leaderboard!" : saved === "offline" ? "Offline mode: result not saved." : ""}
        </p>
      </div>

      <div className="relative z-10 flex flex-col gap-3">
        <button type="button" className="nes-btn is-error big-btn" onClick={onRematch}>
          REMATCH
        </button>
        <Link href="/" className="nes-btn big-btn text-center">
          HOME
        </Link>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[8px] text-white/60">{label}</span>
      <span className="text-[16px] text-[#92cc41]">{value}</span>
    </div>
  );
}
