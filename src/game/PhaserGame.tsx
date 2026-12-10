"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Phaser from "phaser";
import { requestMotionPermission, startShakeDetector } from "@/lib/shake";
import { PodiumScene } from "./PodiumScene";
import { H, RaceScene, W } from "./RaceScene";

type DME = typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> };

export default function PhaserGame() {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<Phaser.Game | null>(null);
  const [needsPermission, setNeedsPermission] = useState(
    () => typeof DeviceMotionEvent !== "undefined" && typeof (DeviceMotionEvent as DME).requestPermission === "function"
  );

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
    game.current = g;
    g.events.on("home", () => router.push("/"));
    let stop: (() => void) | null = null;
    if (!needsPermission) stop = startShakeDetector(() => g.events.emit("shake"));
    const hide = () => setNeedsPermission(false);
    const onKey = () => { hide(); g.events.emit("start"); };
    window.addEventListener("keydown", onKey, { once: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      stop?.();
      g.destroy(true);
      game.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function enable() {
    const ok = await requestMotionPermission();
    setNeedsPermission(false);
    const g = game.current;
    if (!g) return;
    if (ok) {
      const stop = startShakeDetector(() => g.events.emit("shake"));
      g.events.once("destroy", stop);
    }
    g.events.emit("start");
  }

  return (
    <div className="arcade-game fixed inset-0 bg-[#0d0e26] touch-none select-none">
      <div ref={host} className="h-full w-full" />
      {needsPermission && (
        <button
          onClick={enable}
          className="absolute left-1/2 bottom-4 -translate-x-1/2 rounded-full border-2 border-black bg-yellow-300 px-4 py-1.5 text-xs font-bold text-black shadow-[3px_3px_0_#000]"
        >
          TAP TO ENABLE SHAKE
        </button>
      )}
    </div>
  );
}
