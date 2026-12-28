"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Caricamento } from "@/components/Caricamento";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { QUESTIONS, type Answers } from "@/lib/consulenza";
import { markKnown, savePhone, saveVista, savedPhone } from "@/lib/ingresso";
import { COMUNI_MILANO } from "@/lib/comuni-milano";

// Il questionario della consulenza gratuita: una domanda per schermata, poi i contatti.
// Niente codice SMS: appena inviato, nasce l'account e si entra nell'area riservata.

type Step = "indirizzo" | string | "contatti" | "esiste";
const STEPS: Step[] = ["indirizzo", ...QUESTIONS.map((q) => q.id), "contatti"];

export function Consulenza() {
  const router = useRouter();
  const [i, setI] = useState(0);
  // Dopo l'invio: "nuovo" = account appena creato (può entrare nell'area), "esiste" = numero già registrato.
  const [sent, setSent] = useState<"nuovo" | "esiste" | null>(null);
  const [address, setAddress] = useState("");
  // Seguiamo le case in tutta la Città metropolitana di Milano.
  const [city, setCity] = useState("Milano");
  const [answers, setAnswers] = useState<Answers>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const step = sent ? "grazie" : STEPS[i];
  const q = QUESTIONS.find((x) => x.id === step);

  useEffect(() => {
    titleRef.current?.focus();
  }, [step]);

  useEffect(() => setPhone((p) => p || savedPhone()), []);

  const next = () => {
    setError("");
    setI((n) => Math.min(n + 1, STEPS.length - 1));
  };
  const back = () => {
    setError("");
    if (i === 0) router.push("/inizia");
    else setI((n) => n - 1);
  };

  function pick(qid: string, v: string, multi?: boolean) {
    if (!multi) {
      setAnswers((a) => ({ ...a, [qid]: v }));
      window.setTimeout(next, 180);
      return;
    }
    setAnswers((a) => {
      const cur = Array.isArray(a[qid]) ? (a[qid] as string[]) : [];
      if (v === "nessuno") return { ...a, [qid]: cur.includes("nessuno") ? [] : ["nessuno"] };
      const without = cur.filter((x) => x !== "nessuno");
      return { ...a, [qid]: without.includes(v) ? without.filter((x) => x !== v) : [...without, v] };
    });
  }

  async function submit() {
    if (name.trim().length < 2) return setError("Scrivi il tuo nome.");
    if (!/^3\d{8,9}$/.test(phone.replace(/[\s.\-()]/g, "").replace(/^(\+39|0039)/, "")))
      return setError("Scrivi un numero di cellulare italiano, per esempio 347 123 4567.");
    if (!email.trim()) return setError("Scrivi la tua email.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("L'email non sembra giusta.");
    if (!privacy) return setError("Per richiamarti ci serve il consenso privacy.");
    setBusy(true);
    setError("");
    const res = await fetch("/api/consulenza", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address, city, answers, name, phone, email, privacyConsent: privacy, marketingConsent: marketing }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { ok?: boolean; exists?: boolean; error?: string; propertyId?: string | null } | null;
    if (res?.ok && data?.exists) {
      savePhone(phone);
      markKnown();
      setSent("esiste");
      setBusy(false);
      return;
    }
    if (!res?.ok || !data?.ok) {
      setError(data?.error ?? "Non riusciamo a inviare la richiesta. Riprova tra poco.");
      setBusy(false);
      return;
    }
    saveVista("vendi");
    // Dentro l'app: si apre subito l'offerta per prenotare la visita dell'architetto.
    if (data.propertyId) {
      router.push(`/area/offerta?c=${data.propertyId}`);
      return;
    }
    setSent("nuovo");
    setBusy(false);
  }

  const progress = sent ? 1 : (i + 1) / STEPS.length;

  return (
    <div className="flow">
      {busy && (
        <Caricamento
          title="Creiamo il tuo account"
          lines={["Salviamo le tue risposte…", "Aggiungiamo la tua casa…", "Apriamo la tua area riservata…"]}
        />
      )}
      <div className="flow-top">
        <Link href="/" aria-label="Ediligo, torna alla home" className="logo">
          <Logo />
        </Link>
        <p className="flow-top-title">Consulenza gratuita</p>
        <Link href="/" className="icon-btn" aria-label="Esci">
          <Icon name="close" />
        </Link>
      </div>
      <div className="survey-bar" aria-hidden="true">
        <span style={{ width: `${progress * 100}%` }} />
      </div>

      <main className="flow-body" id="contenuto">
        <div className="q" key={step}>
          {!sent && step !== "contatti" && (
            <p className="q-step">
              Domanda {i + 1} di {STEPS.length - 1}
            </p>
          )}

          {step === "indirizzo" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (address.trim().length < 4) return setError("Scrivi via e numero civico.");
                next();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Dov&apos;è la casa che vuoi vendere?
              </h1>
              <p className="sub">Seguiamo le case a Milano e in tutti i comuni della Città metropolitana: il nostro tecnico viene a fare il sopralluogo.</p>
              <div className="q-body form">
                <div className="field full">
                  <label htmlFor="s-address">Via e numero civico</label>
                  <input
                    id="s-address"
                    className="input"
                    autoComplete="street-address"
                    placeholder="Via Pacini 11"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    maxLength={160}
                  />
                </div>
                <div className="field full">
                  <label htmlFor="s-city">Comune</label>
                  <select id="s-city" className="select" value={city} onChange={(e) => setCity(e.target.value)}>
                    {COMUNI_MILANO.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                {error && (
                  <p className="err full" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <div className="q-actions">
                <button type="button" className="icon-btn" onClick={back} aria-label="Indietro">
                  <Icon name="back" />
                </button>
                <button type="submit" className="btn btn-blue btn-lg">
                  Avanti <Icon name="arrow" size={18} />
                </button>
              </div>
            </form>
          )}

          {q && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                {q.title}
              </h1>
              {q.sub && <p className="sub">{q.sub}</p>}
              <div
                className={`q-body choices${q.options.length > 3 ? " two" : ""}`}
                role={q.multi ? "group" : "radiogroup"}
                aria-label={q.title}
              >
                {q.options.map((o) => {
                  const on = q.multi ? ((answers[q.id] as string[] | undefined) ?? []).includes(o.v) : answers[q.id] === o.v;
                  return (
                    <button
                      key={o.v}
                      type="button"
                      role={q.multi ? undefined : "radio"}
                      aria-checked={q.multi ? undefined : on}
                      aria-pressed={q.multi ? on : undefined}
                      className="choice"
                      onClick={() => pick(q.id, o.v, q.multi)}
                    >
                      {q.multi && (
                        <span className="check" aria-hidden="true">
                          {on && <Icon name="check" size={12} stroke={3} />}
                        </span>
                      )}
                      <strong>{o.label}</strong>
                      {o.hint && <span>{o.hint}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="q-actions">
                <button type="button" className="icon-btn" onClick={back} aria-label="Indietro">
                  <Icon name="back" />
                </button>
                {(q.multi || answers[q.id]) && (
                  <button type="button" className="btn btn-blue btn-lg" onClick={next}>
                    Avanti <Icon name="arrow" size={18} />
                  </button>
                )}
              </div>
            </>
          )}

          {step === "contatti" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Ultimo passo: a chi telefoniamo?
              </h1>
              <p className="sub">Ti chiamiamo noi per la consulenza. Intanto ti apriamo la tua area riservata.</p>
              <div className="q-body form">
                <div className="field">
                  <label htmlFor="s-name">Nome</label>
                  <input
                    id="s-name"
                    className="input"
                    autoComplete="given-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={120}
                  />
                </div>
                <div className="field">
                  <label htmlFor="s-phone">Cellulare</label>
                  <div className="phone-box">
                    <span className="phone-prefix" aria-hidden="true">
                      +39
                    </span>
                    <input
                      id="s-phone"
                      className="input input-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="347 123 4567"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                <div className="field full">
                  <label htmlFor="s-email">Email</label>
                  <input
                    id="s-email"
                    className="input"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="nome@email.it"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    maxLength={200}
                  />
                </div>
                <label className="consent full">
                  <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
                  <span>
                    Ho letto l&apos;
                    <Link href="/privacy" target="_blank">
                      informativa privacy
                    </Link>{" "}
                    e voglio essere richiamato per la consulenza.
                  </span>
                </label>
                <label className="consent full">
                  <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
                  <span>Facoltativo: mandatemi consigli e offerte di Ediligo. Posso disiscrivermi quando voglio.</span>
                </label>
                {error && (
                  <p className="err full" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <div className="q-actions">
                <button type="button" className="icon-btn" onClick={back} aria-label="Indietro">
                  <Icon name="back" />
                </button>
                <button type="submit" className="btn btn-blue btn-lg" disabled={busy}>
                  {busy ? "Invio in corso" : "Richiedi la consulenza gratuita"}
                </button>
              </div>
              <p className="small muted" style={{ marginTop: "1rem" }}>
                Niente spam e niente agenzie: ti chiamiamo una volta, poi decidi tu.
              </p>
            </form>
          )}

          {step === "grazie" && (
            <div className="thanks">
              <span className="thanks-ico" aria-hidden="true">
                <Icon name="check" size={34} stroke={3} />
              </span>
              <h1 ref={titleRef} tabIndex={-1}>
                Grazie{name.trim() ? `, ${name.trim().split(" ")[0]}` : ""}!
              </h1>
              <p className="sub">
                Ti richiameremo nel giro di <strong>48 ore</strong> per la consulenza gratuita. Ti diciamo cosa serve per
                vendere e cosa potrebbe bloccarti.
              </p>
              <div className="q-actions">
                {/* Numero nuovo: sei già dentro (sessione aperta). Numero già registrato: l'area ti chiede di accedere. */}
                <Link href={sent === "nuovo" ? "/area?nuovo=1" : "/area?vista=vendi"} className="btn btn-blue btn-lg">
                  Vai alla tua area riservata <Icon name="arrow" size={18} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
