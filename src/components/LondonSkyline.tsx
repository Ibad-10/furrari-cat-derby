const STARS = Array.from({ length: 40 }, (_, i) => {
  const r = (n: number) => (((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1;
  return { x: r(1) * 100, y: r(2) * 55, s: r(3) > 0.8 ? 3 : 2, d: r(4) * 3 };
});

export function Stars() {
  return (
    <div className="stars" aria-hidden>
      {STARS.map((s, i) => (
        <span
          key={i}
          style={{ left: `${s.x.toFixed(2)}%`, top: `${s.y.toFixed(2)}%`, width: s.s, height: s.s, animationDelay: `${s.d.toFixed(2)}s` }}
        />
      ))}
    </div>
  );
}

export function Bus() {
  return (
    <svg viewBox="0 0 30 16" width="78" height="42" shapeRendering="crispEdges">
      <rect x="1" y="1" width="28" height="12" fill="#e1251b" />
      <rect x="1" y="7" width="28" height="1" fill="#a3140e" />
      {[3, 8, 13, 18, 23].map((x) => (
        <rect key={`t${x}`} x={x} y="2.5" width="4" height="3" fill="#bfe3ff" />
      ))}
      {[3, 8, 13, 18].map((x) => (
        <rect key={`b${x}`} x={x} y="9" width="4" height="2.5" fill="#bfe3ff" />
      ))}
      <rect x="24" y="8.5" width="4" height="4.5" fill="#bfe3ff" />
      <circle cx="7" cy="13.5" r="2.2" fill="#111" />
      <circle cx="23" cy="13.5" r="2.2" fill="#111" />
    </svg>
  );
}

export default function LondonSkyline({ className = "", bus = true }: { className?: string; bus?: boolean }) {
  return (
    <div className={`skyline ${className}`} aria-hidden>
      <svg viewBox="0 0 200 80" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" width="100%" height="100%">
        <g fill="#1b1f3b">
          <rect x="0" y="50" width="14" height="30" />
          <rect x="14" y="42" width="10" height="38" />
          <rect x="24" y="55" width="12" height="25" />
          <polygon points="150,80 160,14 170,80" />
          <rect x="120" y="48" width="14" height="32" />
          <rect x="134" y="38" width="10" height="42" />
          <ellipse cx="182" cy="52" rx="7" ry="22" />
          <rect x="175" y="60" width="25" height="20" />
          <rect x="88" y="52" width="30" height="28" />
        </g>
        <g stroke="#2b3163" strokeWidth="1.2" fill="none">
          <circle cx="102" cy="40" r="16" />
          <line x1="102" y1="24" x2="102" y2="56" />
          <line x1="86" y1="40" x2="118" y2="40" />
          <line x1="91" y1="29" x2="113" y2="51" />
          <line x1="113" y1="29" x2="91" y2="51" />
        </g>
        <g>
          <rect x="44" y="26" width="14" height="54" fill="#2a2440" />
          <rect x="42" y="22" width="18" height="6" fill="#2a2440" />
          <polygon points="44,22 51,6 58,22" fill="#2a2440" />
          <rect x="50" y="2" width="2" height="5" fill="#2a2440" />
          <circle cx="51" cy="34" r="5" fill="#ffe08a" />
          <rect x="50.5" y="30.5" width="1" height="3.5" fill="#2a2440" />
          <rect x="51" y="33.5" width="3" height="1" fill="#2a2440" />
          {[44, 50, 56, 62, 68].map((y) => (
            <rect key={y} x="47" y={y} width="2" height="3" fill="#ffd36b" opacity="0.7" />
          ))}
          {[47, 53, 59, 65].map((y) => (
            <rect key={y} x="53" y={y} width="2" height="3" fill="#ffd36b" opacity="0.6" />
          ))}
          <rect x="58" y="56" width="30" height="24" fill="#2a2440" />
          {[62, 68, 74, 80].map((x) => (
            <rect key={x} x={x} y="62" width="2" height="4" fill="#ffd36b" opacity="0.6" />
          ))}
        </g>
        <g fill="#ffd36b" opacity="0.55">
          <rect x="3" y="56" width="2" height="2" />
          <rect x="8" y="62" width="2" height="2" />
          <rect x="17" y="48" width="2" height="2" />
          <rect x="17" y="60" width="2" height="2" />
          <rect x="124" y="54" width="2" height="2" />
          <rect x="138" y="44" width="2" height="2" />
          <rect x="138" y="58" width="2" height="2" />
          <rect x="159" y="40" width="2" height="2" />
          <rect x="179" y="66" width="2" height="2" />
          <rect x="94" y="60" width="2" height="2" />
        </g>
        <g transform="translate(26,30)">
          <rect x="4" y="8" width="2" height="14" fill="#555" />
          <circle cx="5" cy="5" r="5" fill="#dc241f" />
          <circle cx="5" cy="5" r="2.8" fill="#fff" />
          <rect x="-1" y="4" width="12" height="2.4" fill="#0019a8" />
        </g>
        <rect x="0" y="76" width="200" height="4" fill="#111" />
      </svg>
      {bus && (
        <div className="bus">
          <Bus />
        </div>
      )}
    </div>
  );
}
