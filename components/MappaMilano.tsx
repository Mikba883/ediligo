import Image from "next/image";
import { Icon } from "./Icon";
import { Skyline } from "./Skyline";
import mappa from "@/data/mappa-milano.json";

// Mappa di Milano e della Città metropolitana, inclinata in 3D: le strade principali si illuminano,
// al centro i monumenti di Milano. Si rigenera con: npm run build-mappa
const SHOW = ["Rho", "Legnano", "Magenta", "Abbiategrasso", "San Donato Milanese", "Melzo", "Rozzano"];
const PULSE = ["Legnano", "Melzo", "Abbiategrasso", "Rho", "San Donato Milanese"];
const pos = (p: number[]) => ({ left: `${p[0]}%`, top: `${p[1]}%` });

// I servizi, ovunque nella Città metropolitana.
const SERVICES = [
  { icon: "helmet", title: "Sopralluogo a domicilio", text: "Architetto o tecnico, in tutti i comuni" },
  { icon: "shield", title: "Documenti verificati", text: "Planimetria, visura, conformità e APE" },
  { icon: "doc", title: "Proposta e notaio", text: "Tutto pronto per il rogito" },
];

export function MappaMilano() {
  const towns = mappa.towns as Record<string, number[]>;
  const places = mappa.places as Record<string, number[]>;
  return (
    <div className="map3d" role="img" aria-label="Mappa di Milano e dei 133 comuni della Città metropolitana, con i monumenti di Milano al centro">
      <div className="map3d-tilt" style={{ aspectRatio: `${mappa.width} / ${mappa.height}` }}>
        <Image src="/mappa/milano.svg" alt="" fill sizes="(max-width: 900px) 100vw, 1100px" unoptimized />
        {SHOW.map((n) => (
          <span key={n} className="map3d-town" style={pos(towns[n])}>
            {n}
          </span>
        ))}
        {PULSE.map((n) => (
          <span key={n} className="map3d-pin" style={pos(towns[n])} />
        ))}
        <span className="map3d-sky" style={pos(places.Milano)}>
          <Skyline />
        </span>
      </div>
      {SERVICES.map((s, i) => (
        <div key={s.title} className={`map3d-card map3d-card-${i + 1}`} aria-hidden="true">
          <span className="ico">
            <Icon name={s.icon} size={18} />
          </span>
          <span>
            <strong>{s.title}</strong>
            {s.text}
          </span>
        </div>
      ))}
    </div>
  );
}
