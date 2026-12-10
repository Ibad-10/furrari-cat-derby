import Image from "next/image";

export default function MemeFace({ v, size = 32, bob = false, className = "" }: { v: string; size?: number; bob?: boolean; className?: string }) {
  if (!v.startsWith("/cats/")) return <span className={`font-emoji ${className}`}>{v}</span>;
  return (
    <span className={`meme-face ${bob ? "is-bobbing" : ""} ${className}`} style={{ width: size, height: size, borderWidth: Math.max(2, size / 14) }}>
      <Image src={v} alt="" width={size} height={size} unoptimized />
    </span>
  );
}
