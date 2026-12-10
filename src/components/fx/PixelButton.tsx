"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { ReactNode } from "react";

const COLORS = {
  red: { bg: "#dc241f", fg: "#fff" },
  gold: { bg: "#ffd200", fg: "#000" },
  blue: { bg: "#209cee", fg: "#fff" },
  lime: { bg: "#b6ff3b", fg: "#000" },
  white: { bg: "#fff", fg: "#000" },
  dark: { bg: "#12122e", fg: "#fff" },
};

type Props = {
  children: ReactNode;
  color?: keyof typeof COLORS;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  wiggle?: boolean;
  className?: string;
};

export default function PixelButton({ children, color = "red", href, onClick, disabled, wiggle, className = "" }: Props) {
  const c = COLORS[color];
  const inner = (
    <motion.span
      className={`pixel-btn ${className}`}
      style={{ background: c.bg, color: c.fg, opacity: disabled ? 0.5 : 1 }}
      animate={wiggle && !disabled ? { rotate: [0, -1.5, 1.5, 0], scale: [1, 1.03, 1] } : undefined}
      transition={wiggle ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : undefined}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { x: 6, y: 6, boxShadow: "0px 0px 0 #000", scale: 0.98 }}
    >
      {children}
    </motion.span>
  );
  if (href && !disabled)
    return (
      <Link href={href} className="block w-full no-underline!" style={{ textDecoration: "none" }}>
        {inner}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="block w-full bg-transparent border-0 p-0">
      {inner}
    </button>
  );
}
