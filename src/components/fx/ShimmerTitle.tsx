import type { ReactNode } from "react";

export default function ShimmerTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`shimmer-title ${className}`}>{children}</span>;
}
