import { HOUSE_PATH, SMILE_PATH } from "./Logo";

// Il sigillo Ediligo: il timbro che va sull'annuncio quando i documenti sono stati controllati.
export function Sigillo({ size = 220 }: { size?: number }) {
  const ring = "DOCUMENTAZIONE VERIFICATA · EDILIGO · DOCUMENTAZIONE VERIFICATA · EDILIGO · ";
  return (
    <svg className="sigillo" width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="Sigillo Ediligo: documentazione verificata">
      <defs>
        <path id="sigillo-ring" d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1 -148 0" />
        <linearGradient id="sigillo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00e784" />
          <stop offset="1" stopColor="#00a862" />
        </linearGradient>
      </defs>
      {/* Bordo dentellato, come un timbro */}
      <g fill="url(#sigillo-bg)">
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={i} x="62" y="62" width="76" height="76" rx="14" transform={`rotate(${i * 3.75} 100 100)`} />
        ))}
        <circle cx="100" cy="100" r="96" />
      </g>
      <circle cx="100" cy="100" r="88" fill="none" stroke="#00493e" strokeWidth="1.5" strokeDasharray="2 4" />
      <circle cx="100" cy="100" r="60" fill="#00493e" />
      <text fill="#00493e" fontSize="11.5" fontWeight="700" letterSpacing="1.6" fontFamily="var(--font-sans), system-ui, sans-serif">
        <textPath href="#sigillo-ring" textLength="462">
          {ring}
        </textPath>
      </text>
      <g transform="translate(64 60) scale(2.25)">
        <path d={HOUSE_PATH} fill="none" stroke="#00e784" strokeWidth="2.2" strokeLinejoin="round" />
        <path d={SMILE_PATH} fill="none" stroke="#00e784" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <text x="100" y="140" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700" letterSpacing="1.2" fontFamily="var(--font-sans), system-ui, sans-serif">
        VERIFICATA
      </text>
    </svg>
  );
}
