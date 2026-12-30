"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import ShakeCheck from "@/components/ShakeCheck";
import { Leaderboard, ShareQR } from "@/components/HomeWidgets";
import { Panel } from "@/components/ui";

const PhaserGame = dynamic(() => import("@/game/PhaserGame"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 grid place-items-center bg-[#0d0e26] text-white">Loading the derby...</div>,
});

export default function ArcadePage() {
  const [ready, setReady] = useState<{ motion: boolean } | null>(null);
  return (
    <div className="arcade">
      <aside className="arcade-side" aria-label="How to play">
        <Panel title="CONTROLS" tone="red">
          <p className="text-[11px] leading-7 text-white/80">
            MASH <span className="cab-key blink">SPACE</span>
            <br />
            OR <span className="cab-key">←</span> <span className="cab-key">→</span>
            <br />
            FREEZE ON RED.
          </p>
        </Panel>
      </aside>
      <div className="arcade-stage">
        {ready ? <PhaserGame motion={ready.motion} /> : <ShakeCheck onReady={(motion) => setReady({ motion })} />}
      </div>
      <aside className="arcade-side" aria-label="Leaderboard">
        <Panel title="TOP CATS">
          <div className="arcade-board">
            <Leaderboard />
          </div>
        </Panel>
        <Panel title="PLAY ON YOUR PHONE" tone="blue">
          <ShareQR />
        </Panel>
      </aside>
    </div>
  );
}
