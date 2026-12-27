import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { PhotoUpload } from "@/components/app/PhotoUpload";
import { VisitLink } from "@/components/app/VisitLink";
import { Icon } from "@/components/Icon";
import { planLabel } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { listVisitors } from "@/lib/compratori";
import { mappaMissing } from "@/lib/mappa-casa";
import {
  codiceOf,
  comuneOf,
  fotoCasa,
  houseState,
  mappaCasa,
  STEPS,
} from "@/lib/vendita";

// La casa: i 5 passi della vendita, ognuno con il suo stato. Si tocca un passo e si apre.

export const metadata: Metadata = {
  title: "La tua casa — Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function CasaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const d = await loadCasa(id);
  if (d === "off" || !d) return <AreaLogin off={d === "off"} vista="vendi" />;
  const p = d.active;
  if (!p || p.id !== id) notFound();
  const { states, current } = await houseState(d.account.id, p);
  const done = states.filter((x) => x.done).length;
  const now = STEPS.find((x) => x.id === current.id)!;
  const code = codiceOf(p);
  const comune = comuneOf(p) ?? "Milano";
  const foto = fotoCasa(p);
  const vis = await listVisitors(p.id);

  return (
    <AppShell
      d={d}
      tab="vendi"
      back={{ href: "/area", label: "Torna ai tuoi immobili" }}
      propertyId={p.id}
      steps={{ propertyId: p.id, open: null, states, current: current.id }}
      cover
    >
      <div className="casa-layout">
        <section className="casa-top">
          <div className="casa-top-photo">
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt={`Foto di ${houseName(p)}`} />
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mappaCasa(p)} alt={`Mappa della zona di ${houseName(p)}`} />
                {!mappaMissing(p) && (
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="map-credit">
                    © OpenStreetMap
                  </a>
                )}
              </>
            )}
            <PhotoUpload url={`/api/casa/${p.id}/foto`} className="casa-photo-btn" label={foto ? "Cambia la foto della casa" : "Aggiungi la foto della casa"}>
              <Icon name="camera" size={16} /> {foto ? "Cambia foto" : "Aggiungi la foto"}
            </PhotoUpload>
          </div>
          <div className="casa-top-title">
            <h1>{houseName(p)}</h1>
            <p>
              {[!houseName(p).includes(comune) && comune, code && `Codice ${code}`].filter(Boolean).join(", ")}
            </p>
          </div>
        </section>

        <div className="casa-sheet">
          <div className="casa-ora">
            <div className="house-card-bar" role="img" aria-label={`${done} passi su ${STEPS.length} completati`}>
              {states.map((x) => (
                <i key={x.id} className={x.done ? "is-done" : x.id === current.id ? "is-now" : ""} />
              ))}
            </div>
            <div className="casa-ora-riga">
              <span>
                <strong>{now.title}</strong>
                <small>{states.find((x) => x.id === current.id)!.status}</small>
              </span>
              <Link href={`/area/casa/${p.id}/${current.id}`} className="btn btn-blue">
                {done === STEPS.length ? "Rivedi" : "Continua"}
              </Link>
            </div>
          </div>

          <VisitLink propertyId={p.id} visitors={vis.visitors} views={vis.views} />

          <h2 className="app-h2">I passi della vendita</h2>
          <ol className="righe">
            {STEPS.map((s, i) => {
              const st = states[i];
              const isNow = st.id === current.id && !st.done;
              return (
                <li key={s.id}>
                  <Link href={`/area/casa/${p.id}/${s.id}`} className="riga">
                    <span className={`riga-stato${st.done ? " is-done" : isNow ? " is-now" : ""}`} aria-hidden="true">
                      {st.done ? <Icon name="check" size={15} stroke={3.2} /> : s.n}
                    </span>
                    <span className="riga-testo">
                      <strong>{s.title}</strong>
                      <small>
                        {st.status}
                        {st.done && <span className="sr-only"> (fatto)</span>}
                        {isNow && <span className="sr-only"> (da fare ora)</span>}
                      </small>
                    </span>
                    <Icon name="chevron" size={18} />
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/area/extra" className="riga">
                <span className="riga-stato is-ico" aria-hidden="true">
                  <Icon name="tool" size={16} />
                </span>
                <span className="riga-testo">
                  <strong>Servizi extra</strong>
                  <small>Su preventivo, solo se servono</small>
                </span>
                <Icon name="chevron" size={18} />
              </Link>
            </li>
          </ol>
          <p className="casa-piano">
            Piano: <b>{planLabel(p)}</b>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
