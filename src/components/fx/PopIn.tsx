"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

export default function PopIn({
  children,
  delay = 0,
  from = 0.2,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  from?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ scale: from, opacity: 0, rotate: -6 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 520, damping: 14, delay }}
    >
      {children}
    </motion.div>
  );
}
