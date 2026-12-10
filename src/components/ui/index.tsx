"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import PixelButton from "@/components/fx/PixelButton";

const RANK_BG = ["#fff", "#ffd200", "#c0c0c0", "#cd7f32", "#e76e55"];
export const rankColor = (n: number) => RANK_BG[n] ?? "#fff";
export const ord = (n: number) => (n === 1 ? "1ST" : n === 2 ? "2ND" : n === 3 ? "3RD" : `${n}TH`);

export function GameButton({ size = "md", className = "", ...p }: ComponentProps<typeof PixelButton> & { size?: "sm" | "md" | "lg" }) {
  return <PixelButton {...p} className={`${size === "lg" ? "game-btn-lg" : size === "sm" ? "game-btn-sm" : ""} ${className}`} />;
}

export function Panel({ title, tone = "gold", children, className = "" }: { title?: ReactNode; tone?: "gold" | "red" | "blue"; children: ReactNode; className?: string }) {
  return (
    <section className={`game-panel tone-${tone} ${className}`}>
      {title && <h2 className="panel-title">{title}</h2>}
      {children}
    </section>
  );
}

export function Badge({ children, bg = "#ffd200", fg = "#000", className = "" }: { children: ReactNode; bg?: string; fg?: string; className?: string }) {
  return (
    <span className={`game-badge ${className}`} style={{ background: bg, color: fg }}>
      {children}
    </span>
  );
}

export function SpeedMeter({ value, max = 6, segments = 10 }: { value: number; max?: number; segments?: number }) {
  const lit = Math.round(Math.min(1, value / max) * segments);
  return (
    <div className="speed-meter" role="meter" aria-label="Speed" aria-valuenow={Number(value.toFixed(1))} aria-valuemin={0} aria-valuemax={max}>
      {Array.from({ length: segments }, (_, i) => (
        <i key={i} style={i < lit ? { background: i < segments * 0.5 ? "#b6ff3b" : i < segments * 0.8 ? "#ffd200" : "#dc241f" } : undefined} />
      ))}
    </div>
  );
}

export function HudBar({ round, rounds, phase, pos, speed, maxSpeed = 6 }: { round: number; rounds: number; phase: string; pos: number; speed: number; maxSpeed?: number }) {
  const phaseBg = phase === "SHAKE" ? "#dc241f" : phase === "LOOK" ? "#ffd200" : "#0019a8";
  return (
    <header className="hud relative z-10">
      <div>
        <div className="hud-label">ROUND</div>
        <div className="flex items-center gap-2">
          <span className="text-[12px]">
            {round}/{rounds}
          </span>
          <Badge bg={phaseBg} fg={phase === "LOOK" ? "#000" : "#fff"} className="text-[7px]!">
            {phase}
          </Badge>
        </div>
      </div>
      <motion.div key={pos} className="hud-pos" style={{ background: rankColor(pos) }} initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
        {pos ? ord(pos) : "--"}
      </motion.div>
      <div>
        <div className="hud-label text-right">SPEED {speed.toFixed(1)}/s</div>
        <SpeedMeter value={speed} max={maxSpeed} />
      </div>
    </header>
  );
}

export function ProgressLane({
  n,
  progress,
  me,
  moving,
  label,
  rank,
  spriteWidth = 56,
  children,
  overlay,
}: {
  n: number;
  progress: number;
  me?: boolean;
  moving?: boolean;
  label: ReactNode;
  rank?: number;
  spriteWidth?: number;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  return (
    <div className={`track-lane ${me ? "is-me" : ""} ${moving ? "is-moving" : ""}`}>
      <span className="lane-num">{n}</span>
      <span className={`lane-name ${me ? "text-[#ffd200]" : "text-white/85"}`}>{label}</span>
      {rank ? (
        <span className="lane-rank" style={{ background: rankColor(rank) }}>
          {ord(rank)}
        </span>
      ) : null}
      <div className="track-finish" />
      <div
        className="absolute bottom-1 z-[4]"
        style={{ left: `calc(20px + (100% - ${spriteWidth + 38}px) * ${Math.max(0, Math.min(1, progress)).toFixed(4)})`, transition: me ? "left 120ms linear" : undefined }}
      >
        {children}
      </div>
      {overlay}
    </div>
  );
}

export function Modal({ open, children, onClose }: { open: boolean; children: ReactNode; onClose?: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-modal>
          <motion.div
            className="w-full max-w-sm"
            initial={{ scale: 0.4, y: 40 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
