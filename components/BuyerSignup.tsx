"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Caricamento } from "@/components/Caricamento";
import { Icon } from "@/components/Icon";
import { markKnown, savePhone, saveVista, savedPhone } from "@/lib/ingresso";
import { BUDGET, MUTUO, TEMPI, type BuyerInput } from "@/lib/compratori-opzioni";

// Il modulo di chi compra.
// mode "signup" (pagina Trova casa): nome, cellulare, email, privacy e le tre domande; nasce l'account e si entra nell'app.
// mode "profile" (da Account, già dentro): solo le domande, per completare o cambiare il profilo.
type Opt = readonly { id: string; label: string }[];

function Chips({ name, label, list, value, onChange }: { name: string; label: string; list: Opt; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="bs-field">
      <legend>{label}</legend>
      <div className="bs-chips">
        {list.map((o) => (
          <label key={o.id} className={`bs-chip${value === o.id ? " is-on" : ""}`}>
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function BuyerSignup({
  mode,
  codice,
  initial,
  submitLabel,
  onExists,
  onLogin,
}: {
  mode: "signup" | "profile";
  codice?: string | null;
  initial?: Partial<BuyerInput> | null;
  submitLabel?: string;
  /** il numero ha già un account: senza, compare il link per entrare */
  onExists?: () => void;
  /** "Hai già un account?": senza, è un link all'app */
  onLogin?: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [budget, setBudget] = useState(initial?.budget ?? "");
  const [mutuo, setMutuo] = useState(initial?.mutuo ?? "");
  const [tempi, setTempi] = useState(initial?.tempi ?? "");
  const [zona, setZona] = useState(initial?.zona ?? "");
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [exists, setExists] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const signup = mode === "signup";

  useEffect(() => {
    if (signup) setPhone((p) => p || savedPhone());
  }, [signup]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (signup) {
      if (name.trim().length < 2) return setError("Scrivi il tuo nome.");
      if (!/^3\d{8,9}$/.test(phone.replace(/[\s.\-()]/g, "").replace(/^(\+39|0039)/, "")))
        return setError("Scrivi un numero di cellulare italiano, per esempio 347 123 4567.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Scrivi un'email giusta.");
    }
    if (!budget) return setError("Scegli il tuo budget.");
    if (!mutuo) return setError("Dicci se ti serve il mutuo.");
    if (!tempi) return setError("Dicci entro quando vuoi comprare.");
    if (signup && !privacy) return setError("Per registrarti serve il consenso privacy.");
    setBusy(true);
    setError("");
    const res = await fetch("/api/compratore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, email, budget, mutuo, tempi, zona, codice, privacyConsent: privacy, marketingConsent: marketing }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { ok?: boolean; exists?: boolean; next?: string; error?: string } | null;
    if (!res?.ok || !data?.ok) {
      setError(data?.error ?? "Non riusciamo a registrarti adesso. Riprova tra poco.");
      setBusy(false);
      return;
    }
    if (data.exists) {
      savePhone(phone);
      markKnown();
      if (onExists) return onExists();
      setExists(data.next ?? "/area/compra");
      setBusy(false);
      return;
    }
    if (!signup) {
      // Già dentro: resta sulla pagina, si aggiorna il riepilogo.
      setBusy(false);
      setSaved(true);
      router.refresh();
      return;
    }
    saveVista("compra");
    router.push(data.next ?? "/area/compra");
    router.refresh();
  }

  if (exists)
    return (
      <div className="bs-done" role="status">
        <span className="bs-done-ico" aria-hidden="true">
          <Icon name="user" size={22} />
        </span>
        <div>
          <strong>Questo numero ha già un account Ediligo.</strong>
          <p>Entra con il cellulare: ti mandiamo un codice via SMS e trovi le case che hai visto.</p>
          <Link href={exists} className="btn btn-blue">
            Entra con il cellulare <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
    );

  return (
    <form className="bs-form" onSubmit={submit} noValidate>
      {busy && signup && (
        <Caricamento
          title="Creiamo il tuo account"
          lines={["Salviamo cosa cerchi…", "Prepariamo il tuo profilo…", codice ? "Apriamo la casa…" : "Apriamo la tua app…"]}
        />
      )}
      {signup && (
        <div className="bs-grid">
          <label className="bs-in">
            <span>Nome e cognome</span>
            <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Giulia Verdi" />
          </label>
          <label className="bs-in">
            <span>Cellulare</span>
            <input
              className="input"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="347 123 4567"
            />
          </label>
          <label className="bs-in bs-wide">
            <span>Email</span>
            <input
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="giulia@email.it"
            />
          </label>
        </div>
      )}

      <Chips name="budget" label="Il tuo budget" list={BUDGET} value={budget} onChange={setBudget} />
      <Chips name="mutuo" label="Ti serve un mutuo?" list={MUTUO} value={mutuo} onChange={setMutuo} />
      <Chips name="tempi" label="Entro quando vuoi comprare?" list={TEMPI} value={tempi} onChange={setTempi} />
      <label className="bs-in">
        <span>
          Dove cerchi? <small>(facoltativo)</small>
        </span>
        <input className="input" value={zona} onChange={(e) => setZona(e.target.value)} placeholder="Es. Isola, Città Studi, Sesto San Giovanni" />
      </label>

      {signup && (
        <div className="bs-consents">
          <label className="consent">
            <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
            <span>
              Ho letto l&apos;<Link href="/privacy">informativa privacy</Link>. I miei contatti vanno al proprietario solo quando chiedo di
              vedere una casa.
            </span>
          </label>
          <label className="consent">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
            <span>Avvisatemi quando esce una casa adatta a me (facoltativo).</span>
          </label>
        </div>
      )}

      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="bs-saved" role="status">
          <Icon name="check" size={15} stroke={3} /> Profilo salvato
        </p>
      )}
      <button className="btn btn-blue btn-lg bs-submit" disabled={busy}>
        {busy ? "Un attimo…" : (submitLabel ?? (signup ? "Registrati gratis" : "Salva il profilo"))}
        {!busy && <Icon name="arrow" size={18} />}
      </button>
      {signup && (
        <p className="small muted bs-login">
          Hai già un account? {onLogin ? (
            <button type="button" className="link-btn" onClick={onLogin}>
              Entra con il cellulare
            </button>
          ) : (
            <Link href={codice ? `/area/compra?codice=${codice}` : "/area/compra"}>Entra con il cellulare</Link>
          )}
        </p>
      )}
    </form>
  );
}
