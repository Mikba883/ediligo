import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AreaLogin } from "@/components/AreaLogin";
import { InstallInvite } from "@/components/InstallApp";
import { Icon } from "@/components/Icon";
import { isPremium, planLabel } from "@/lib/area";
import { houseName, loadCasa } from "@/lib/casa-data";
import { VISTA_HOME } from "@/lib/ingresso";
import { mappaMissing } from "@/lib/mappa-casa";
import { euro, unico } from "@/lib/site";
import { comuneOf, fotoCasa, houseState, mappaCasa, OFFERTA_IMG, STEPS } from "@/lib/vendita";
import { vistaDi } from "@/lib/vista";

// Tab "La tua casa" (vista di chi vende), come la home di un'app: le schede dei tuoi immobili con la foto (quello della consulenza c'è già),
// i servizi in riquadri colorati e, in fondo, "Aggiungi un immobile" (in alto solo per chi non ne ha ancora). Tocchi la scheda e si aprono i 5 passi.

export const metadata: Metadata = {
  title: "Vendi — La tua app Ediligo",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const TILES = [
  { step: "sopralluogo", title: "Sopralluogo", text: "L'architetto a casa tua", img: STEPS[0].img },
  { step: "documenti", title: "Documenti", text: "Carica e verifica", img: STEPS[1].img },
  { step: "annuncio", title: "Annuncio", text: "Scritto dall'AI", img: STEPS[2].img },
  { step: "proposta", title: "Proposta", text: "Quando arriva l'offerta", img: STEPS[3].img },
] as const;

export default async function VendiPage({ searchParams }: { searchParams: Promise<{ nuovo?: string; vista?: string }> }) {
  const sp = await searchParams;
  const d = await loadCasa();
  if (d === "off" || !d) return <AreaLogin off={d === "off"} />;
  // Chi l'ultima volta comprava riparte da lì. Il menu e i link di chi vende passano ?vista=vendi.
  if (!sp.nuovo && sp.vista !== "vendi" && (await vistaDi(d)) === "compra") redirect(VISTA_HOME.compra);

  const first = d.account.name?.split(" ")[0];
  const cards = await Promise.all(d.properties.map(async (p) => ({ p, s: await houseState(d.account.id, p) })));
  const main = d.properties[0] ?? null;
  const free = d.properties.find((p) => !isPremium(p)) ?? null;
  const add = (
    <Link href="/consulenza" className="prop-row prop-row-add">
      <span className="prop-row-img prop-add-ico" aria-hidden="true">
        <Icon name="plus" size={22} stroke={2.5} />
      </span>
      <span className="prop-row-text">
        <strong>{main ? "Aggiungi immobile" : "Aggiungi il tuo immobile"}</strong>
        <small>Due minuti di domande, poi lo trovi qui.</small>
      </span>
      <Icon name="chevron" size={18} />
    </Link>
  );
  const tileHref = (step: string) => (main ? `/area/casa/${main.id}/${step}` : "/consulenza");

  return (
    <AppShell d={d} tab="vendi">
      <div className="app-hello">
        <h1>Ciao{first ? `, ${first}` : ""}</h1>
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
          <Image src={OFFERTA_IMG} alt="" fill sizes="(min-width: 1000px) 900px, 100vw" className="promo-img" />
          <span className="promo-text">
            <strong>Diventa Premium: architetto, documenti, annuncio e proposta</strong>
            <span className="promo-cta">
              Anticipi {euro(unico.price)}, ti tornano al preliminare
            </span>
          </span>
        </Link>
      )}

      <section aria-labelledby="h-immobili">
        <div className="app-h2-row">
          <h2 id="h-immobili" className="app-h2">
            I tuoi immobili
          </h2>
        </div>
        <ul className={`house-cards${cards.length === 1 ? " is-one" : ""}`}>
          {cards.map(({ p, s }) => {
            const step = STEPS.find((x) => x.id === s.current.id)!;
            const done = s.states.filter((x) => x.done).length;
            const foto = fotoCasa(p);
            return (
              <li key={p.id}>
                <Link href={`/area/casa/${p.id}`} className="house-card">
                  <span className="house-card-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={foto ?? mappaCasa(p)} alt="" />
                    <span className={`plan-pill ${isPremium(p) ? "is-premium" : "is-free"}`}>{planLabel(p)}</span>
                    {!foto && !mappaMissing(p) && <span className="map-credit">© OpenStreetMap</span>}
                    <span className="house-card-title">
                      <strong className="house-card-name">{houseName(p)}</strong>
                      {!houseName(p).includes(comuneOf(p) ?? "Milano") && <span className="house-card-city">{comuneOf(p) ?? "Milano"}</span>}
                    </span>
                  </span>
                  <span className="house-card-body">
                    <span className="house-card-bar" aria-hidden="true">
                      {s.states.map((x) => (
                        <i key={x.id} className={x.done ? "is-done" : x.id === s.current.id ? "is-now" : ""} />
                      ))}
                    </span>
                    <span className="house-card-next">
                      Passo {step.n} di 5: <b>{step.title}</b>
                      <span className="sr-only"> ({done} fatti)</span>
                    </span>
                    <span className="house-card-go">
                      Apri la tua casa
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          {!main && <li>{add}</li>}
        </ul>
      </section>

      <section aria-labelledby="h-servizi" className="app-section">
        <h2 id="h-servizi" className="app-h2">
          I servizi per la tua vendita
        </h2>
        <ul className="righe">
          {TILES.map((t) => (
            <li key={t.step}>
              <Link href={tileHref(t.step)} className="riga">
                <span className="riga-foto">
                  <Image src={t.img} alt="" fill sizes="64px" />
                </span>
                <span className="riga-testo">
                  <strong>{t.title}</strong>
                  <small>{t.text}</small>
                </span>
                <Icon name="chevron" size={18} />
              </Link>
            </li>
          ))}
          <li>
            <Link href="/area/extra" className="riga">
              <span className="riga-foto riga-ico">
                <Icon name="tool" size={22} />
              </span>
              <span className="riga-testo">
                <strong>Servizi extra</strong>
                <small>APE, planimetria, pratiche: su preventivo</small>
              </span>
              <Icon name="chevron" size={18} />
            </Link>
          </li>
        </ul>
      </section>

      {main && <div className="app-section">{add}</div>}

      <InstallInvite />
    </AppShell>
  );
}
