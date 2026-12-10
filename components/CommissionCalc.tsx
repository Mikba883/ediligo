"use client";

import { useState } from "react";
import { euro, packages, vatRate } from "@/lib/site";

const PRESETS = [2, 3, 4];

function PctField({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
  return (
    <fieldset className="pct-field">
      <legend>{label}</legend>
      <div className="pct-row">
        {PRESETS.map((p) => (
          <button key={p} type="button" className="pct-chip" aria-pressed={value === p} onClick={() => onChange(p)}>
            {p}%
          </button>
        ))}
        <label className="pct-custom">
          <span className="sr-only">{label}, percentuale personalizzata</span>
          <input
            id={id}
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={value}
            onChange={(e) => onChange(Math.min(10, Math.max(0, Number(e.target.value) || 0)))}
          />
          <span aria-hidden="true">%</span>
        </label>
      </div>
    </fieldset>
  );
}

export function CommissionCalc({ cta = { href: "/valuta", label: "Scopri quanto vale casa tua" } }: { cta?: { href: string; label: string } } = {}) {
  const [price, setPrice] = useState(400000);
  const [sellerPct, setSellerPct] = useState(3);
  const [buyerPct, setBuyerPct] = useState(3);
  const [withVat, setWithVat] = useState(true);

  const vat = withVat ? 1 + vatRate : 1;
  const agency = Math.round(price * (sellerPct / 100) * vat);
  const buyer = Math.round(price * (buyerPct / 100) * vat);
  const ediligo = packages.find((p) => p.id === "completo")!.price;
  const saving = Math.max(0, agency - ediligo);
  const max = Math.max(agency, ediligo, 1);
  const pctLabel = `${sellerPct.toLocaleString("it-IT")}%${withVat ? " + IVA" : ""}`;

  return (
    <div className="calc" id="provvigione">
      <div className="calc-inputs">
        <h2>Quanto risparmi senza agenzia?</h2>
        <p className="sub">Bastano due numeri: il prezzo della casa e la provvigione che ti chiede l&apos;agenzia.</p>

        <div className="field" style={{ marginTop: "2rem" }}>
          <label htmlFor="calc-price">1. Prezzo della casa</label>
          <div className="price-input">
            <input
              id="calc-price"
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
        </div>

        <PctField id="pct-seller" label="2. Provvigione che ti chiede l'agenzia" value={sellerPct} onChange={setSellerPct} />

        <label className="consent" style={{ marginTop: "1.25rem" }}>
          <input type="checkbox" checked={withVat} onChange={(e) => setWithVat(e.target.checked)} />
          <span>Più IVA al 22% (l&apos;agenzia la aggiunge quasi sempre)</span>
        </label>

        <details className="calc-more">
          <summary>E chi compra? Anche lui paga l&apos;agenzia</summary>
          <PctField id="pct-buyer" label="Provvigione di chi compra" value={buyerPct} onChange={setBuyerPct} />
        </details>
      </div>

      <div className="calc-out" aria-live="polite">
        <p className="calc-save-label">Con Ediligo risparmi</p>
        <p className="big-number">{euro(saving)}</p>
        <p className="calc-explain">
          Su una casa da <strong>{euro(price)}</strong> l&apos;agenzia ti chiede <strong>{euro(agency)}</strong> ({pctLabel}). Con
          Ediligo paghi <strong>{euro(ediligo)}</strong>, prezzo fisso.
        </p>

        <div className="calc-bars" role="img" aria-label={`Agenzia ${euro(agency)}, Ediligo ${euro(ediligo)}`}>
          <div className="calc-bar">
            <span className="calc-bar-name">Agenzia</span>
            <span className="calc-bar-track">
              <span className="calc-bar-fill agency" style={{ width: `${(agency / max) * 100}%` }} />
            </span>
            <strong>{euro(agency)}</strong>
          </div>
          <div className="calc-bar">
            <span className="calc-bar-name">Ediligo</span>
            <span className="calc-bar-track">
              <span className="calc-bar-fill ours" style={{ width: `${Math.max(2, (ediligo / max) * 100)}%` }} />
            </span>
            <strong>{euro(ediligo)}</strong>
          </div>
        </div>

        <div className="calc-net">
          <p>Quanto ti resta della vendita</p>
          <div>
            <span>Con l&apos;agenzia</span>
            <strong>{euro(price - agency)}</strong>
          </div>
          <div className="win">
            <span>Con Ediligo</span>
            <strong>{euro(price - ediligo)}</strong>
          </div>
        </div>

        <p className="calc-note">
          Anche chi compra risparmia {euro(buyer)} di agenzia: a parità di budget può offrirti di più.
        </p>
        <a href={cta.href} className="btn btn-white calc-cta">
          {cta.label}
        </a>
      </div>
    </div>
  );
}
