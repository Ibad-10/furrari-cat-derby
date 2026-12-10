import { statNames, type CatPersona } from "@/lib/persona";
import s from "./character.module.css";

function TrackArt() {
  return (
    <svg className={s.trackArt} viewBox="0 0 320 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true" shapeRendering="crispEdges">
      <defs>
        <pattern id="fcd-windows" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect x="3" y="3" width="3" height="4" fill="#c6edcc" />
        </pattern>
      </defs>
      <circle cx="217" cy="58" r="44" fill="#ffd061" />
      <path fill="#fff4c5" d="M0 31h18v-5h8v-7h24v6h12v6h20v5H0zm224-10h13v-5h7V9h19v6h11v6h17v4h-67z" />
      <path fill="#79b2a1" d="M0 66h16v-9h26v12h23V56h12v-9h8v9h11v17h22V59h22v9h22V45h14v-9h9v9h12v24h27V57h23v12h22V48h11v-8h7v8h14v12h19v45H0z" />
      <path fill="#387573" d="M0 85h21V73h19v11h13V61h5v-6h6v6h5v26h15V72h20v10h24v-8h29v12h18V71h26v13h17V68h19v17h17V61h5v-7h4V42h2v12h4v7h5v25h20V74h17v-4h10v4h10v36H0z" />
      <path fill="url(#fcd-windows)" d="M0 88h55v16H0zm88-9h13v21H88zm109 12h35v10h-35zm94-10h29v20h-29z" />
      <rect x="262" y="65" width="8" height="8" fill="#fff0b9" /><path d="M266 66v4h3" stroke="#285058" fill="none" strokeWidth="2" />
      <path fill="#fef2c8" d="M0 105h320v5H0z" /><path fill="#eb5c37" d="M0 105h20v5H0zm40 0h20v5H40zm40 0h20v5H80zm40 0h20v5h-20zm40 0h20v5h-20zm40 0h20v5h-20zm40 0h20v5h-20zm40 0h20v5h-20z" />
      <path fill="#54566a" d="M0 110h320v40H0z" />
      <path fill="#8d8794" d="M0 119h320v2H0zm0 20h320v2H0z" />
      <path fill="#f9dfad" d="M0 127h30l-4 3H0zm67 0h44l-4 3H63zm82 0h44l-4 3h-44zm82 0h44l-4 3h-44zm82 0h7v3h-11z" />
    </svg>
  );
}

function RookieFace() {
  return (
    <svg viewBox="0 0 20 18" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#292431" d="M2 1h3v2h2v2h6V3h2V1h3v6h1v7h-2v2h-3v1H6v-1H3v-2H1V7h1z" />
      <path fill="#efad52" d="M3 3h2v2h2v1h6V5h2V3h2v5h1v5h-2v2h-4v1H7v-1H4v-2H2V8h1z" />
      <path fill="#c87535" d="M8 6h2v3H8zm3 0h2v2h-2zM2 9h3v1H2zm13 0h3v1h-3z" />
      <path fill="#ffe8ab" d="M5 12h3v-1h4v1h3v2h-2v1H7v-1H5z" />
      <path fill="#28232a" d="M5 10h2v2H5zm8 0h2v2h-2zm-4 2h2v1H9zm1 1h1v1h-1z" />
    </svg>
  );
}

export default function DriverCard({ photo, persona, issue }: { photo?: string; persona: CatPersona | null; issue: number }) {
  const serial = String(issue).padStart(3, "0");
  return (
    <article className={`${s.card} nes-container holo`} aria-label="Racing cat trading card">
      <div className={s.cardHead}><span><b>FCD</b> MOTOR CLUB</span><span>LDN / S01</span></div>
      <div className={s.scene}>
        <TrackArt />
        <span className={s.edition}>ROOKIE SERIES</span>
        <span className={s.glint} aria-hidden="true">+</span>
        <div className={s.cat}>
          <i className={s.tail} /><i className={s.paws} /><i className={s.jersey}><b>09</b></i>
          <div className={s.head}>
            {photo ? (
              // The portrait is a local, downscaled camera image, not a Next image asset.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Your cat's racing portrait" />
            ) : <RookieFace />}
          </div>
        </div>
        <span className={s.trackLabel}>01 / LONDON CIRCUIT</span>
      </div>
      <div className={s.cardBody}>
        <div className={s.identity}><div>
          <small>DRIVER NO. {serial}</small>
          <h2>{persona?.name ?? "Unsigned rookie"}</h2>
          <p>{persona?.title ?? "One photo from the starting grid."}</p>
        </div><span className={s.seal} aria-hidden="true">{persona?.emoji ?? "\u2605"}</span></div>
        {persona && <p className={s.bio}>{persona.bio}</p>}
        <div className={s.stats}>
          {statNames.map((key) => (
            <div key={key} className={s.stat}>
              <div><span>{key}</span><b>{persona ? `${persona.stats[key]}/10` : "--"}</b></div>
              <span className={s.meter} aria-hidden="true"><i style={{ width: `${(persona?.stats[key] ?? 0) * 10}%` }} /></span>
            </div>
          ))}
        </div>
        {persona && <blockquote className={s.quote}>&ldquo;{persona.catchphrase}&rdquo;</blockquote>}
      </div>
      <footer className={s.cardFoot}><span>MEME RATING</span><strong>{persona?.meme_rating ?? "UNRATED"}</strong></footer>
    </article>
  );
}
