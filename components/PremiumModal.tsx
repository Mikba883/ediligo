"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { attivaPiano, useRitorno } from "@/components/app/attiva";
import { Icon } from "@/components/Icon";
import { euro, unico } from "@/lib/site";

// Popup "Passa al Supporto Completo": si apre da qualunque punto dell'area con openPremium() (evento sul window),
// così il bottone "Carica" dei documenti, il menu e la pagina della proposta usano lo stesso popup.
// Pagamento: con online si va su Stripe; altrimenti il piano (pacchetto "base") si attiva subito.

const EVENT = "ediligo:premium";
export const openPremium = (reason?: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: reason ?? null }));

const PERKS: { icon: string; title: string; text: string }[] = [
  { icon: "upload", title: "Carichi i documenti", text: "Rogito, visura, planimetria, APE: PDF o foto, usati solo per la tua vendita." },
  { icon: "spark", title: "L'AI li legge e li incrocia", text: "Ti dice cosa torna e cosa no, con il semaforo verde, giallo o rosso." },
  { icon: "key", title: "Proposta e preliminare precompilati", text: "Con i dati già letti dai documenti: tu controlli, il notaio conferma." },
  { icon: "megaphone", title: "Annuncio, visite e trattativa", text: "Annuncio per i portali, e in arrivo la segretaria virtuale: il tuo numero resta privato." },
];

export function PremiumButton({ className, children, reason }: { className?: string; children: ReactNode; reason?: string }) {
  return (
    <button type="button" className={className} onClick={() => openPremium(reason)}>
      {children}
    </button>
  );
}

export function PremiumModal({ propertyId, online }: { propertyId: string | null; online: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "paying" | "done">("idle");
  const [error, setError] = useState("");
  useRitorno(() => setState("idle"));
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      setReason((e as CustomEvent<string | null>).detail);
      setState("idle");
      setError("");
      setOpen(true);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    box.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function pay() {
    if (!propertyId) return;
    setState("paying");
    setError("");
    const r = await attivaPiano(propertyId, unico.id);
    if (r.stato === "via") return;
    if (r.stato === "errore") {
      setError(r.testo);
      return setState("idle");
    }
    setState("done");
    router.refresh();
    setTimeout(() => setOpen(false), 1400);
  }

  if (!open) return null;
  return (
    <div className="pm-backdrop" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="pm" role="dialog" aria-modal="true" aria-labelledby="pm-title" tabIndex={-1} ref={box}>
        <button type="button" className="pm-x" aria-label="Chiudi" onClick={() => setOpen(false)}>
          <Icon name="close" size={18} />
        </button>

        {state === "done" ? (
          <div className="pm-done" role="status">
            <span className="pm-done-ico">
              <Icon name="check" size={30} stroke={3} />
            </span>
            <h2 id="pm-title">Hai il Supporto Completo!</h2>
            <p>Ora puoi caricare i documenti.</p>
          </div>
        ) : (
          <>
            <div className="pm-head">
              <span className="pm-badge">
                <Icon name="star" size={14} /> Supporto Completo
              </span>
              <h2 id="pm-title">{reason ?? "Sblocca tutta l'area"}</h2>
              <p>Tutto quello che serve per vendere casa da privato, senza provvigione.</p>
            </div>

            <ul className="pm-perks">
              {PERKS.map((x) => (
                <li key={x.title}>
                  <span className="pm-perk-ico" aria-hidden="true">
                    <Icon name={x.icon} size={18} />
                  </span>
                  <span>
                    <strong>{x.title}</strong>
                    <small>{x.text}</small>
                  </span>
                </li>
              ))}
            </ul>

            <div className="pm-price">
              <span>
                <strong>{euro(unico.price)}</strong> una volta sola
              </span>
              <small>Niente provvigione, niente abbonamento. Gli extra solo se servono, su preventivo.</small>
            </div>

            <button type="button" className="btn btn-blue btn-lg pm-pay" onClick={pay} disabled={state === "paying" || !propertyId}>
              {state === "paying" ? (online ? "Un attimo…" : "Attivazione…") : `${online ? "Paga" : "Prenota a"} ${euro(unico.price)}`}
            </button>
            {error && (
              <p className="small pm-error" role="alert">
                {error}
              </p>
            )}
            <p className="small muted pm-note">
              {online
                ? `Paghi con carta sulla pagina sicura di Stripe. I tuoi ${euro(unico.price)} tornano quando chi compra firma il preliminare; se non ci si arriva, restano a Ediligo.`
                : "Il pagamento online arriva a breve: per ora il piano si attiva subito e ti contattiamo noi per il saldo."}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
