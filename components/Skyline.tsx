// I monumenti di Milano in 3D, illuminati di notte: Castello Sforzesco, Duomo, Torre Velasca,
// Pirellone, Torre UniCredit e le torri di CityLife. Stanno in piedi al centro della mappa.
// Ogni edificio ha la facciata chiara e il fianco più scuro, per dare profondità.
// Guglie del Duomo: posizione e altezza.
const SPIRES = [
  [82, 12],
  [90, 16],
  [98, 20],
  [120, 20],
  [128, 16],
  [136, 12],
];

const Side = ({ d }: { d: string }) => <path d={d} fill="url(#sk-side)" />;

export function Skyline() {
  return (
    <svg className="skyline" viewBox="0 0 300 170" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sk-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe2a8" />
          <stop offset="0.55" stopColor="#f2a54a" />
          <stop offset="1" stopColor="#b8571a" />
        </linearGradient>
        <linearGradient id="sk-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9792e" />
          <stop offset="1" stopColor="#6e2f0c" />
        </linearGradient>
        <linearGradient id="sk-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d8fff0" />
          <stop offset="1" stopColor="#3fcf98" />
        </linearGradient>
        <radialGradient id="sk-halo" cx="0.5" cy="1" r="0.7">
          <stop offset="0" stopColor="#ffb35c" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="150" cy="160" rx="150" ry="22" fill="url(#sk-halo)" />

      {/* Castello Sforzesco: mura merlate e la Torre del Filarete */}
      <g>
        <Side d="M64 160V128l6-4v32z" />
        <path d="M8 160V128h4v-4h4v4h6v-4h4v4h6v-4h4v4h6v-4h4v4h6v-4h4v4h4v32z" fill="url(#sk-front)" />
        <Side d="M44 128V84l5-4v44z" />
        <path d="M26 128V84h18v44z" fill="url(#sk-front)" />
        <path d="M24 84h22l-3-8H27z" fill="#ffe2a8" />
        <Side d="M43 76l3-2v-12l-3 2z" />
        <path d="M30 76V64h13v12z" fill="url(#sk-front)" />
        <path d="M28 64h17l-8.5-10z" fill="#ffe2a8" />
        <path d="M33 110h8v18h-8z" fill="#6e2f0c" opacity="0.55" />
      </g>

      {/* Duomo: facciata gotica, guglie e la Madonnina */}
      <g>
        <Side d="M140 160V112l7-5v48z" />
        <path d="M78 160V112l31-18 31 18v48z" fill="url(#sk-front)" />
        {SPIRES.map(([x, h]) => {
          const base = 113 - (Math.min(x - 78, 140 - x) * 18) / 31;
          return <path key={x} d={`M${x - 2} ${base}v-${h}l2-6 2 6v${h}z`} fill="#ffe2a8" />;
        })}
        <path d="M106 100V58l3-14 3 14v42z" fill="#ffe2a8" />
        <circle cx="109" cy="41" r="2.2" fill="#fff6d8" />
        {[86, 96, 106, 116, 126].map((x) => (
          <path key={x} d={`M${x} 160v-24a4 4 0 0 1 8 0v24z`} fill="#6e2f0c" opacity="0.5" />
        ))}
      </g>

      {/* Torre Velasca: il fusto e la testa più larga */}
      <g>
        <Side d="M168 160V96l4-3v67z" />
        <path d="M154 160V96h14v64z" fill="url(#sk-front)" />
        <path d="M150 96l-2-4V62h24v30l-4 4z" fill="url(#sk-front)" />
        <Side d="M172 92V62l4-3v30z" />
        <path d="M148 62h24l4-3h-24z" fill="#ffe2a8" />
      </g>

      {/* Pirellone */}
      <g>
        <Side d="M197 160V48l5-3v115z" />
        <path d="M181 160V48l8-4 8 4v112z" fill="url(#sk-glass)" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M183 ${56 + i * 8.5}h12`} stroke="#0b3a31" strokeOpacity="0.35" strokeWidth="1" />
        ))}
      </g>

      {/* Torre UniCredit: la curva e la guglia */}
      <g>
        <Side d="M234 160V58l4-2v104z" />
        <path d="M207 160V86c0-20 12-30 27-30v104z" fill="url(#sk-glass)" />
        <path d="M232.5 56V8l1.5-4 1.5 4v48z" fill="#d8fff0" />
        <circle cx="234" cy="6" r="2" fill="#ffffff" />
      </g>

      {/* CityLife: Torre Isozaki (dritta) e Torre Hadid (che gira) */}
      <g>
        <Side d="M256 160V40l4-3v123z" />
        <path d="M242 160V40h14v120z" fill="url(#sk-glass)" />
        <path d="M240 40h18v-6h-18z" fill="#d8fff0" />
        <Side d="M290 160V66l4-3v97z" />
        <path d="M266 160l4-94h18l2 94z" fill="url(#sk-glass)" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${268 - i * 0.3} ${150 - i * 11}q11 -5 21 0`} fill="none" stroke="#0b3a31" strokeOpacity="0.35" strokeWidth="1" />
        ))}
      </g>
    </svg>
  );
}
