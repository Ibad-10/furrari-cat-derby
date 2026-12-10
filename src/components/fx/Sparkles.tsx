"use client";

import { motion } from "motion/react";

const DEFAULT = ["✨", "⭐", "🐾", "💥", "🐟"];

/** One-shot emoji burst. Change `burstKey` (or remount) to fire again. Parent must be position: relative. */
export default function Sparkles({
  burstKey = 0,
  emojis = DEFAULT,
  count = 12,
  radius = 90,
  loop = false,
}: {
  burstKey?: number | string;
  emojis?: string[];
  count?: number;
  radius?: number;
  loop?: boolean;
}) {
  return (
    <span key={burstKey} className="font-emoji pointer-events-none absolute left-1/2 top-1/2 z-20" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 2) * 0.4;
        const d = radius * (0.6 + ((i * 37) % 10) / 20);
        return (
          <motion.span
            key={i}
            className="absolute text-[18px]"
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, scale: [0, 1.3, 0.8], opacity: [1, 1, 0], rotate: (i % 2 ? 1 : -1) * 180 }}
            transition={{ duration: 0.9, ease: "easeOut", delay: (i % 4) * 0.04, repeat: loop ? Infinity : 0, repeatDelay: 1.2 }}
          >
            {emojis[i % emojis.length]}
          </motion.span>
        );
      })}
    </span>
  );
}
