"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

export default function ScreenShake({
  active,
  intensity = 3,
  children,
  className = "",
}: {
  active: boolean;
  intensity?: number;
  children: ReactNode;
  className?: string;
}) {
  const i = intensity;
  return (
    <motion.div
      className={className}
      animate={active ? { x: [0, -i, i, -i / 2, i / 2, 0], y: [0, i / 2, -i / 2, i / 3, 0, 0] } : { x: 0, y: 0 }}
      transition={active ? { duration: 0.32, repeat: Infinity, ease: "linear" } : { duration: 0.1 }}
    >
      {children}
    </motion.div>
  );
}
