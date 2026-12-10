"use client";

import { motion } from "motion/react";
import type { CSSProperties } from "react";
import PixelCat from "@/components/PixelCat";
import type { Cat } from "@/lib/cats";

type Props = {
  cat: Cat;
  photoUrl?: string | null;
  size?: number;
  mode?: "bob" | "run" | "bounce";
  delay?: number;
  className?: string;
};

const MODES = {
  bob: { animate: { y: [0, -4, 0], scaleY: [1, 1.04, 1] }, duration: 1.2 },
  run: { animate: { y: [0, -6, 0, -2, 0], scaleX: [1, 1.12, 0.94, 1.04, 1], scaleY: [1, 0.9, 1.1, 0.97, 1] }, duration: 0.42 },
  bounce: { animate: { y: [0, -26, 0, -8, 0], scaleX: [1.15, 0.9, 1.2, 1, 1.15], scaleY: [0.85, 1.15, 0.8, 1, 0.85] }, duration: 0.9 },
};

export default function AnimatedCat({ cat, photoUrl, size = 56, mode = "run", delay = 0, className = "" }: Props) {
  const m = MODES[mode];
  return (
    <motion.div
      className={className}
      style={{ display: "inline-block", transformOrigin: "50% 100%" }}
      animate={m.animate}
      transition={{ duration: m.duration, repeat: Infinity, ease: "easeInOut", delay }}
    >
      <PixelCat cat={cat} photoUrl={photoUrl} size={size} running={mode !== "bob"} />
    </motion.div>
  );
}

export function CatParade({ cats, size = 44, className = "" }: { cats: Cat[]; size?: number; className?: string }) {
  const dur = 9;
  return (
    <div className={`relative w-full overflow-hidden pointer-events-none ${className}`} style={{ height: size * 1.5 }}>
      {cats.map((c, i) => (
        <div
          key={c.id}
          className="absolute bottom-1 parade-walker"
          style={{ "--start": `${-size * 1.6}px`, animationDuration: `${dur}s`, animationDelay: `${-(i / cats.length) * dur - (i % 3) * 0.4}s` } as CSSProperties}
        >
          <AnimatedCat cat={c} size={i % 2 ? size : size * 1.15} mode="run" delay={i * 0.1} />
        </div>
      ))}
    </div>
  );
}
