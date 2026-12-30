"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Phaser from "phaser";
import { getCommentator } from "@/lib/commentator";
import { startShakeDetector } from "@/lib/shake";
import { PodiumScene } from "./PodiumScene";
import { H, RaceScene, W } from "./RaceScene";

export default function PhaserGame({ motion }: { motion: boolean }) {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current) return;
    const g = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host.current,
      width: W,
      height: H,
      backgroundColor: "#6fd3ff",
      pixelArt: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [RaceScene, PodiumScene],
    });
    g.events.on("home", () => router.push("/"));
    // ShakeCheck has already asked for motion permission; without it no events arrive and tapping still works.
    const stop = motion ? startShakeDetector(() => g.events.emit("shake")) : () => {};
    const onKey = () => g.events.emit("start");
    window.addEventListener("keydown", onKey, { once: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      stop();
      g.destroy(true);
      getCommentator().stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="arcade-game fixed inset-0 bg-[#0d0e26] touch-none select-none">
      <div ref={host} className="h-full w-full" />
    </div>
  );
}
