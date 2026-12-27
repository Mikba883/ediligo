"use client";

import { useState } from "react";
import { euro, quotaAcquirente, unico, vatRate } from "@/lib/site";

// Il calcolatore della home B: una sola colonna, come uno scontrino.
// Due domande in cima (prezzo e provvigione), poi le righe una sotto l'altra fino al totale: quanto risparmi.
// Niente interruttori: l'IVA sulla provvigione c'è quasi sempre, quindi è sempre nel conto e scritta in chiaro.

const RATES = [2, 3, 4];

// chi: "vende" (home) o "compra" (Trova casa): cambiano le parole e quello che si paga a Ediligo.
export function SavingsReceipt({ cta, chi = "vende" }: { cta: { href: string; label: string }; chi?: "vende" | "compra" }) {
  const compra = chi === "compra";
  const [price, setPrice] = useState(400000);
  const [rate, setRate] = useState(3);

  const plan = unico;
  const fee = Math.round((price * rate) / 100);
  const vat = Math.round(fee * vatRate);
  const agency = fee + vat;
  const saving = compra ? Math.max(0, agency - quotaAcquirente) : agency;
  const pct = (n: number) => n.toLocaleString("it-IT");

  return (
    <div className="receipt-wrap">
      <div className="receipt" aria-live="polite">
        <div className="receipt-ask">
          <label htmlFor="r-price">{compra ? "Quanto costa la casa?" : "A quanto vendi casa?"}</label>
          <div className="price-input">
            <input
              id="r-price"
              inputMode="numeric"
              value={price.toLocaleString("it-IT")}
              onChange={(e) => setPrice(Math.min(5_000_000, Number(e.target.value.replace(/\D/g, "")) || 0))}
            />
            <span aria-hidden="true">€</span>
          </div>
          <input
            className="slider"
            type="range"
            min={100000}
            max={1500000}
            step={5000}
            value={Math.min(1500000, Math.max(100000, price))}
            onChange={(e) => setPrice(Number(e.target.value))}
            aria-label="Prezzo della casa"
          />
          <div className="receipt-rate" role="radiogroup" aria-label="Provvigione dell'agenzia">
            <span>Provvigione dell&apos;agenzia</span>
            <div>
              {RATES.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={rate === r} className="pct-chip" onClick={() => setRate(r)}>
                  {r}%
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="receipt-paper">
          <p className="receipt-title">{compra ? "La casa che compri" : "La vendita di casa tua"}</p>

          <dl className="receipt-lines">
            <div className="receipt-line">
              <dt>{compra ? "Prezzo della casa" : "Prezzo di vendita"}</dt>
              <dd>{euro(price)}</dd>
            </div>
          </dl>

          <p className="receipt-group">Con l&apos;agenzia</p>
          <dl className="receipt-lines">
            <div className="receipt-line">
              <dt>Provvigione {pct(rate)}%</dt>
              <dd>{euro(fee)}</dd>
            </div>
            <div className="receipt-line">
              <dt>IVA 22%</dt>
              <dd>{euro(vat)}</dd>
            </div>
            <div className="receipt-line receipt-sub bad">
              <dt>Paghi all&apos;agenzia</dt>
              <dd>{euro(agency)}</dd>
            </div>
          </dl>

          <p className="receipt-group">Con Ediligo</p>
          <dl className="receipt-lines">
            {compra ? (
              <div className="receipt-line">
                <dt>Quota fissa al preliminare</dt>
                <dd>{euro(quotaAcquirente)}</dd>
              </div>
            ) : (
              <>
                <div className="receipt-line">
                  <dt>Anticipi all&apos;inizio</dt>
                  <dd>{euro(plan.price)}</dd>
                </div>
                <div className="receipt-line">
                  <dt>Ti tornano al preliminare</dt>
                  <dd>−{euro(plan.price)}</dd>
                </div>
              </>
            )}
            <div className="receipt-line receipt-sub">
              <dt>Paghi a Ediligo</dt>
              <dd>{euro(compra ? quotaAcquirente : 0)}</dd>
            </div>
          </dl>

          <div className="receipt-total">
            <span>Risparmi</span>
            <strong>{euro(saving)}</strong>
          </div>
          <p className="receipt-foot">
            {compra ? "Spendi" : "Ti restano"} <strong>{euro(compra ? price + quotaAcquirente : price)}</strong> invece di{" "}
            {euro(compra ? price + agency : price - agency)}.
          </p>
        </div>
      </div>
      <a href={cta.href} className="btn btn-blue btn-lg receipt-cta">
        {cta.label}
      </a>
    </div>
  );
}
