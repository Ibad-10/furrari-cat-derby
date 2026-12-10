import type { Cat } from "@/lib/cats";

type Props = {
  cat: Cat;
  photoUrl?: string | null;
  running?: boolean;
  size?: number;
  className?: string;
};

export default function PixelCat({ cat, photoUrl, running = false, size = 64, className = "" }: Props) {
  const isNyan = cat.id === "nyan";
  const isMax = cat.id === "maxwell";
  const h = size * 0.75;
  const face = photoUrl || cat.img;
  const hs = face ? size * 0.62 : size * 0.5;
  return (
    <div
      className={`pixel-cat ${running ? "is-running" : ""} ${className}`}
      style={{ width: size, height: h, position: "relative" }}
      aria-label={cat.name}
    >
      {isNyan && (
        <div className="nyan-trail" style={{ width: size * 0.9, top: h * 0.25, height: h * 0.45, right: size * 0.78 }} />
      )}
      <svg viewBox="0 0 16 12" width={size} height={h} shapeRendering="crispEdges" style={{ position: "absolute", inset: 0 }}>
        <g className="cat-tail">
          <rect x="0" y="3" width="1" height="2" fill={cat.body} />
          <rect x="1" y="4" width="1" height="2" fill={cat.body} />
          <rect x="0" y="2" width="1" height="1" fill={isMax ? cat.accent : cat.body} />
        </g>
        {isNyan ? (
          <>
            <rect x="2" y="3" width="9" height="6" fill={cat.accent} />
            <rect x="3" y="4" width="7" height="4" fill={cat.body} />
            <rect x="4" y="5" width="1" height="1" fill="#e0307a" />
            <rect x="7" y="4" width="1" height="1" fill="#e0307a" />
            <rect x="8" y="6" width="1" height="1" fill="#e0307a" />
          </>
        ) : (
          <>
            <rect x="2" y="4" width="9" height="5" fill={cat.body} />
            <rect x="3" y="3" width="7" height="1" fill={cat.body} />
            <rect x="4" y="6" width="5" height="3" fill={cat.accent} opacity={isMax ? 1 : 0.55} />
          </>
        )}
        <g className="legs-a">
          <rect x="3" y="9" width="1" height="3" fill={isNyan ? "#888" : cat.body} />
          <rect x="5" y="9" width="1" height="2" fill={isNyan ? "#888" : cat.body} />
          <rect x="8" y="9" width="1" height="3" fill={isNyan ? "#888" : cat.body} />
          <rect x="10" y="9" width="1" height="2" fill={isNyan ? "#888" : cat.body} />
        </g>
        <g className="legs-b">
          <rect x="2" y="9" width="1" height="2" fill={isNyan ? "#888" : cat.body} />
          <rect x="1" y="10" width="1" height="1" fill={isNyan ? "#888" : cat.body} />
          <rect x="6" y="9" width="1" height="3" fill={isNyan ? "#888" : cat.body} />
          <rect x="9" y="9" width="1" height="2" fill={isNyan ? "#888" : cat.body} />
          <rect x="11" y="10" width="1" height="2" fill={isNyan ? "#888" : cat.body} />
        </g>
      </svg>
      <div
        className={`cat-head ${face ? "has-face" : ""}`}
        style={{
          position: "absolute",
          width: hs,
          height: hs,
          right: face ? -size * 0.12 : -size * 0.05,
          top: face ? -size * 0.24 : -size * 0.12,
          borderRadius: "50%",
          background: isNyan ? "#9a9a9a" : cat.body,
          border: `${Math.max(face ? 3 : 2, size / (face ? 16 : 24))}px solid #000`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: size * 0.34,
          lineHeight: 1,
          overflow: "hidden",
        }}
      >
        {face ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={face} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
        ) : (
          <span>{cat.face}</span>
        )}
        {!face && <><span className="ear ear-l" style={{ borderBottomColor: isNyan ? "#9a9a9a" : cat.body }} />
        <span className="ear ear-r" style={{ borderBottomColor: isNyan ? "#9a9a9a" : cat.body }} /></>}
      </div>
    </div>
  );
}
