import Image from "next/image";
import { Icon } from "./Icon";
import mappa from "@/data/mappa-milano.json";

// Mappa di Milano e della Città metropolitana, inclinata in 3D, con le strade principali che si illuminano.
// Si rigenera con: node scripts/build-mappa.mjs
const SHOW = ["Rho", "Legnano", "Magenta", "Abbiategrasso", "Sesto San Giovanni", "San Donato Milanese", "Melzo", "Rozzano"];
const pos = (p: number[]) => ({ left: `${p[0]}%`, top: `${p[1]}%` });

export function MappaMilano() {
  const towns = mappa.towns as Record<string, number[]>;
  const places = mappa.places as Record<string, number[]>;
  return (
    <div className="map3d" role="img" aria-label="Mappa di Milano e dei comuni della Città metropolitana">
      <div className="map3d-tilt" style={{ aspectRatio: `${mappa.width} / ${mappa.height}` }}>
        <Image src="/mappa/milano.svg" alt="" fill sizes="(max-width: 900px) 100vw, 1100px" unoptimized priority={false} />
        {SHOW.map((n) => (
          <span key={n} className="map3d-town" style={pos(towns[n])}>
            {n}
          </span>
        ))}
        <span className="map3d-city" style={pos(places.Milano)}>
          Milano
        </span>
        <span className="map3d-pin" style={pos(places["Città Studi"])} />
        <span className="map3d-pin" style={pos(places.Navigli)} />
        <span className="map3d-pin" style={pos(places.Isola)} />
      </div>
      <div className="map3d-card map3d-card-1" aria-hidden="true">
        <span className="ico">
          <Icon name="helmet" size={18} />
        </span>
        <span>
          <strong>Sopralluogo in corso</strong>
          Città Studi · architetto
        </span>
      </div>
      <div className="map3d-card map3d-card-2" aria-hidden="true">
        <span className="ico">
          <Icon name="shield" size={18} />
        </span>
        <span>
          <strong>Casa verificata</strong>
          Navigli · pronta per l&apos;annuncio
        </span>
      </div>
    </div>
  );
}
