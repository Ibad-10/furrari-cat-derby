"use client";
import Image from "next/image";
import { useState } from "react";

export default function MemeFace({ v, size = 32, bob = false, className = "" }: { v: string; size?: number; bob?: boolean; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!v.startsWith("/cats/") || broken) return <span className={`font-emoji ${className}`}>{v.startsWith("/cats/") ? "🐱" : v}</span>;
  return (
    <span className={`meme-face ${bob ? "is-bobbing" : ""} ${className}`} style={{ width: size, height: size, borderWidth: Math.max(2, size / 14) }}>
      <Image src={v} alt="" width={size} height={size} unoptimized onError={() => setBroken(true)} />
    </span>
  );
}
