import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { PhotoUpload } from "@/components/app/PhotoUpload";
import { Icon } from "@/components/Icon";
import { isPremium, planLabel } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { euro, unico } from "@/lib/site";
import { comuneOf, DEFAULT_CASA, fotoCasa, houseState, STEPS } from "@/lib/vendita";

// Tab "Vendi", come la home di un'app: le schede dei tuoi immobili con la foto (quello della consulenza c'è già),
// "Aggiungi un immobile", e sotto i servizi in riquadri colorati. Tocchi la scheda e si aprono i 5 passi.

export const metadata: Metadata = {
  title: "Vendi — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const TILES = [
  { step: "sopralluogo", title: "Sopralluogo", text: "L'architetto a casa tua", tone: "sky", img: STEPS[0].img },
  { step: "documenti", title: "Documenti", text: "Carica e verifica", tone: "butter", img: STEPS[1].img },
  { step: "annuncio", title: "Annuncio", text: "Scritto dall'AI", tone: "peach", img: STEPS[2].img },
  { step: "proposta", title: "Proposta", text: "Quando arriva l'offerta", tone: "lilac", img: STEPS[3].img },
] as const;

export default async function VendiPage({ searchParams }: { searchParams: Promise<{ nuovo?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;

  const first = d.account.name?.split(" ")[0];
  const cards = await Promise.all(d.properties.map(async (p) => ({ p, s: await houseState(d.account.id, p) })));
  const main = d.properties[0] ?? null;
  const free = d.properties.find((p) => !isPremium(p)) ?? null;
  const tileHref = (step: string) => (main ? `/area/casa/${main.id}/${step}` : "/consulenza");

  return (
    <AppShell d={d} tab="vendi">
      <div className="app-hello">
        <h1>Ciao{first ? `, ${first}` : ""} 👋</h1>
        <p>Vendi casa da privato, senza provvigione.</p>
      </div>

      {sp.nuovo && (
        <div className="area-welcome" role="status">
          <Icon name="check" size={20} stroke={3} />
          <p>
            <strong>Benvenuto!</strong> Ti richiamiamo nel giro di 48 ore. Intanto tocca la tua casa per vedere i passi della vendita.
          </p>
        </div>
      )}

      {free && (
        <Link href={`/area/offerta?c=${free.id}`} className="promo">
          <Image src={STEPS[0].img} alt="" fill sizes="(min-width: 1000px) 900px, 100vw" className="promo-img" />
          <span className="promo-text">
            <small>Il primo passo</small>
            <strong>Prenota la visita dell&apos;architetto</strong>
            <span className="promo-cta">
              {euro(unico.price)} · Prenota <Icon name="arrow" size={16} />
            </span>
          </span>
        </Link>
      )}

      <section aria-labelledby="h-immobili">
        <div className="app-h2-row">
          <h2 id="h-immobili" className="app-h2">
            I tuoi immobili
          </h2>
          <Link href="/consulenza" className="app-h2-link">
            <Icon name="plus" size={16} /> Aggiungi
          </Link>
        </div>
        <ul className="house-cards">
          {cards.map(({ p, s }) => {
            const step = STEPS.find((x) => x.id === s.current.id)!;
            const done = s.states.filter((x) => x.done).length;
            const foto = fotoCasa(p);
            return (
              <li key={p.id} className="house-card">
                <div className="house-card-photo">
                  {foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={foto} alt={`Foto di ${houseName(p)}`} />
                  ) : (
                    <Image src={DEFAULT_CASA} alt="" fill sizes="(min-width: 1000px) 460px, 100vw" />
                  )}
                  <span className={`plan-pill ${isPremium(p) ? "is-premium" : "is-free"}`}>
                    {isPremium(p) && <Icon name="star" size={11} />}
                    {planLabel(p)}
                  </span>
                  <PhotoUpload url={`/api/casa/${p.id}/foto`} className="house-card-cam" label={foto ? "Cambia la foto della casa" : "Aggiungi la foto della casa"}>
                    <Icon name="camera" size={16} /> {foto ? "Cambia foto" : "Aggiungi foto"}
                  </PhotoUpload>
                </div>
                <Link href={`/area/casa/${p.id}`} className="house-card-body">
                  <strong className="house-card-name">{houseName(p)}</strong>
                  <span className="house-card-city">
                    <Icon name="pin" size={14} /> {comuneOf(p) ?? "Milano"}
                  </span>
                  <span className="house-card-bar" aria-hidden="true">
                    {s.states.map((x) => (
                      <i key={x.id} className={x.done ? "is-done" : x.id === s.current.id ? "is-now" : ""} />
                    ))}
                  </span>
                  <span className="house-card-next">
                    <span>
                      <small>
                        Passo {step.n} di 5 · {done} fatti
                      </small>
                      <b>{step.title}</b>
                    </span>
                    <span className="house-card-go" aria-hidden="true">
                      <Icon name="arrow" size={18} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          <li>
            <Link href="/consulenza" className="house-add">
              <span className="house-add-ico" aria-hidden="true">
                <Icon name="plus" size={22} stroke={2.5} />
              </span>
              <span>
                <strong>{cards.length ? "Aggiungi un altro immobile" : "Aggiungi il tuo immobile"}</strong>
                <small>Due minuti di domande, poi lo trovi qui.</small>
              </span>
            </Link>
          </li>
        </ul>
      </section>

      <section aria-labelledby="h-servizi" className="app-section">
        <h2 id="h-servizi" className="app-h2">
          I servizi per la tua vendita
        </h2>
        <div className="svc-grid">
          {TILES.map((t) => (
            <Link key={t.step} href={tileHref(t.step)} className={`svc tone-${t.tone}`}>
              <span className="svc-text">
                <strong>{t.title}</strong>
                <small>{t.text}</small>
              </span>
              <span className="svc-img">
                <Image src={t.img} alt="" fill sizes="160px" />
              </span>
            </Link>
          ))}
        </div>
        <div className="svc-row">
          <Link href="/area/extra" className="svc-line">
            <span className="svc-line-ico tone-rose">
              <Icon name="tool" size={20} />
            </span>
            <span>
              <strong>Servizi extra</strong>
              <small>APE, planimetria, pratiche: su preventivo</small>
            </span>
            <Icon name="chevron" size={18} />
          </Link>
          <Link href="/area/compra" className="svc-line">
            <span className="svc-line-ico tone-sky">
              <Icon name="bag" size={20} />
            </span>
            <span>
              <strong>Vuoi comprare?</strong>
              <small>Vedi i documenti di una casa con il codice</small>
            </span>
            <Icon name="chevron" size={18} />
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
