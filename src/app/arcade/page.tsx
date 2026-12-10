"use client";

import dynamic from "next/dynamic";

const PhaserGame = dynamic(() => import("@/game/PhaserGame"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 grid place-items-center bg-[#0d0e26] text-white">Loading the derby...</div>,
});

export default function ArcadePage() {
  return <PhaserGame />;
}
