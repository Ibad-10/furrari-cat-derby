"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Leaderboard, ShareQR } from "@/components/HomeWidgets";
import { Panel } from "@/components/ui";

const FRAMED = ["/setup", "/race", "/room"];
const WIDE = ["/setup", "/room"];

export default function Cabinet({ children }: { children: ReactNode }) {
  const path = usePathname() ?? "/";
  if (!FRAMED.some((p) => path === p || path.startsWith(`${p}/`))) return <>{children}</>;
  return (
    <div className={`cab${WIDE.some((p) => path === p) ? " cab-wide" : ""}`}>
      <aside className="cab-side" aria-label="Leaderboard preview">
        <Panel title="TOP CATS">
          <div className="cab-scroll">
            <Leaderboard />
          </div>
        </Panel>
      </aside>
      <div className="cab-screen">{children}</div>
      <aside className="cab-side" aria-label="How to play">
        <Panel title="CONTROLS" tone="red">
          <p className="text-[10px] leading-5 text-white/80">
            NO PHONE? <span className="cab-key blink">SPACE</span>
            <br />
            MASH ON SHAKE. STOP ON LOOK OR FREEZE.
          </p>
        </Panel>
        <Panel title="PLAY ON YOUR PHONE" tone="blue">
          <ShareQR />
        </Panel>
      </aside>
    </div>
  );
}
