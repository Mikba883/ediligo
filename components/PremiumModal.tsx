"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { euro, unico } from "@/lib/site";

// Popup "Passa al Supporto Completo": si apre da qualunque punto dell'area con openPremium() (evento sul window),
// così il bottone "Carica" dei documenti, il menu e la pagina della proposta usano lo stesso popup.
// Pagamento: per ora "Paga" attiva subito il piano (pacchetto "base"); il pagamento online arriverà dopo.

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

export function PremiumModal({ propertyId }: { propertyId: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "paying" | "done" | "error">("idle");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      setReason((e as CustomEvent<string | null>).detail);
      setState("idle");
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
    const res = await fetch(`/api/casa/${propertyId}/pacchetto`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack: unico.id }),
    }).catch(() => null);
    if (!res?.ok) return setState("error");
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
              {state === "paying" ? "Attivazione…" : `Prenota a ${euro(unico.price)}`}
            </button>
            {state === "error" && (
              <p className="small pm-error" role="alert">
                Non siamo riusciti ad attivare il piano. Riprova tra poco.
              </p>
            )}
            <p className="small muted pm-note">Il pagamento online arriva a breve: per ora il piano si attiva subito e ti contattiamo noi per il saldo.</p>
          </>
        )}
      </div>
    </div>
  );
}
