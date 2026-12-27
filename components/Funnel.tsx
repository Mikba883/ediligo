"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";
import Image from "next/image";
import { Logo } from "./Logo";
import { Stepper } from "./Stepper";
import type { Extracted } from "@/lib/extract-schema";
import { REPORT_KEY } from "@/lib/report-key";
import type { Building, Heating } from "@/lib/report-schema";
import { euro, packages } from "@/lib/site";
import {
  type Condition,
  type Energy,
  type Extra,
  type Outdoor,
  type OutdoorSize,
  type SqmKind,
  estimate,
  outdoorSizes,
  parseListingUrl,
  zoneForPoint,
  zoneSource,
  zoneTrend,
  zones,
  zonesOfCity,
  cities,
  DEFAULT_CITY,
} from "@/lib/valuation";

// Se un indirizzo (dall'annuncio o dai documenti) nomina un capoluogo, quella è la città.
function cityIn(text: string): string | null {
  const t = ` ${text.toLowerCase()} `;
  const hit = cities
    .filter((c) => new RegExp(`[\\s,(]${c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s,)]`).test(t))
    .sort((a, b) => b.name.length - a.name.length)[0];
  return hit?.name ?? null;
}

type Mode = "link" | "documenti" | "dati";
type StepId =
  | "start"
  | "link"
  | "docs"
  | "reading"
  | "review"
  | "address"
  | "analysis"
  | "contact"
  | "otp"
  | "sqm"
  | "condition"
  | "floor"
  | "extras"
  | "energy"
  | "timing"
  | "result";
type Timing = "subito" | "3-mesi" | "6-mesi" | "curiosita";
type Field = "address" | "sqm" | "condition" | "floor" | "lift" | "extras" | "energy";

// Tre modi di partire: link dell'annuncio, documenti, oppure domande una per schermata.
// Con link e documenti l'AI compila una scheda che il venditore controlla prima di andare avanti.
const FLOWS: Record<Mode, StepId[]> = {
  link: ["start", "link", "reading", "review", "analysis", "timing", "contact", "otp", "result"],
  documenti: ["start", "docs", "reading", "review", "analysis", "timing", "contact", "otp", "result"],
  dati: ["start", "address", "analysis", "sqm", "condition", "floor", "extras", "energy", "timing", "contact", "otp", "result"],
};
const NOT_QUESTIONS: StepId[] = ["start", "link", "docs", "reading", "review", "analysis", "contact", "otp", "result"];

// I passi con il nome che si vedono in alto, per ogni modo di partire.
const CHECK_PHASES: { label: string; steps: StepId[] }[] = [
  { label: "Il contatto", steps: ["timing", "contact", "otp"] },
  { label: "Il valore", steps: ["result"] },
];
const PHASES: Record<Mode, { label: string; steps: StepId[] }[]> = {
  dati: [
    { label: "La casa", steps: ["address", "analysis"] },
    { label: "I dettagli", steps: ["sqm", "condition", "floor", "extras", "energy"] },
    ...CHECK_PHASES,
  ],
  link: [
    { label: "L'annuncio", steps: ["link", "reading"] },
    { label: "Controllo", steps: ["review", "analysis"] },
    ...CHECK_PHASES,
  ],
  documenti: [
    { label: "I documenti", steps: ["docs", "reading"] },
    { label: "Controllo", steps: ["review", "analysis"] },
    ...CHECK_PHASES,
  ],
};

type DocFile = { id: string; name: string; mediaType: "application/pdf" | "image/jpeg"; data: string; size: number };
type Read = { status: "idle" | "loading" | "done" } | { status: "error"; error: string };
const MAX_DOCS = 4;
const MAX_DOC_BYTES = 3_000_000;

type GeoHit = {
  label: string;
  street: string;
  houseNumber: string | null;
  quarter: string | null;
  postcode: string | null;
  lat: number;
  lng: number;
  omiZone: string | null;
};
type Geo =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; hit: GeoHit }
  | { status: "error"; error: string };

const conditionOptions: [Condition, string, string][] = [
  ["da-ristrutturare", "Da ristrutturare", "Impianti o bagni da rifare"],
  ["buono", "Buono", "Abitabile così com'è"],
  ["ristrutturato", "Ristrutturata", "Lavori negli ultimi 10 anni"],
  ["nuovo", "Nuova", "Mai abitata o appena finita"],
];
const extraOptions: [Extra, string][] = [
  ["balcone", "Balcone"],
  ["terrazzo", "Terrazzo"],
  ["giardino", "Giardino"],
  ["box", "Box o posto auto"],
  ["cantina", "Cantina"],
];
const startWays: { mode: Mode; title: string; text: string; time: string; icon: string; src: string; bg: string; ink: string }[] = [
  {
    mode: "link",
    title: "Ho già un annuncio",
    text: "Incolli il link: leggiamo noi metri, piano, stato e foto. Tu controlli.",
    time: "Circa 1 minuto",
    icon: "link",
    src: "/immagini/annunci/annunci-05-camera-da-letto.jpg",
    bg: "var(--sky)",
    ink: "var(--sky-ink)",
  },
  {
    mode: "documenti",
    title: "Ho la visura o la planimetria",
    text: "Carichi il PDF o una foto: prendiamo i metri ufficiali e ti diciamo cosa controllare.",
    time: "Circa 1 minuto",
    icon: "doc",
    src: "/immagini/team/team-04-progetto-architetto.jpg",
    bg: "var(--lilac)",
    ink: "var(--lilac-ink)",
  },
  {
    mode: "dati",
    title: "Rispondo a qualche domanda",
    text: "Indirizzo e sei domande veloci, una per schermata.",
    time: "Circa 2 minuti",
    icon: "home",
    src: "/immagini/annunci/annunci-10-facciate-italiane.jpg",
    bg: "var(--mint)",
    ink: "var(--mint-ink)",
  },
];
const outdoorLabel: Record<Outdoor, string> = { balcone: "Balconi", terrazzo: "Terrazzo", giardino: "Giardino" };
const sqmKindOptions: [SqmKind, string][] = [
  ["commerciali", "Da visura o annuncio"],
  ["calpestabili", "Misurati dentro casa"],
  ["non-so", "Non lo so"],
];
const energyOptions: [Energy, string][] = [
  ["alta", "A o B"],
  ["media", "C o D"],
  ["bassa", "E, F o G"],
  ["non-so", "Non lo so"],
];
const timingOptions: [Timing, string, string][] = [
  ["subito", "Il prima possibile", "Voglio partire adesso"],
  ["3-mesi", "Entro 3 mesi", "Mi sto organizzando"],
  ["6-mesi", "Tra 6 mesi o più", "Sto valutando"],
  ["curiosita", "Voglio solo sapere quanto vale", "Per ora nessun piano"],
];

export function Funnel({
  packageId,
  initialAddress,
  initialMode,
  initialUrl,
  casa,
}: {
  packageId?: string;
  initialAddress?: string;
  initialMode?: string;
  initialUrl?: string;
  /** dall'area di chi vende: la casa da valutare, oppure "nuova" */
  casa?: string;
}) {
  const startFromAddress = Boolean(initialAddress && initialAddress.trim().length >= 4 && /\d/.test(initialAddress));
  const initialLink = initialUrl ? parseListingUrl(initialUrl) : null;
  const startMode: Mode = startFromAddress ? "dati" : initialMode === "link" || initialLink?.ok ? "link" : initialMode === "documenti" ? "documenti" : "dati";
  const [mode, setMode] = useState<Mode>(startMode);
  const [index, setIndex] = useState(() => {
    if (startFromAddress) return FLOWS.dati.indexOf("analysis");
    if (startMode === "link") return FLOWS.link.indexOf(initialLink?.ok ? "reading" : "link");
    if (startMode === "documenti") return FLOWS.documenti.indexOf("docs");
    return 0;
  });
  const [link, setLink] = useState(initialLink?.ok ? initialLink.url : (initialUrl ?? ""));
  const [linkError, setLinkError] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [address, setAddress] = useState(initialAddress?.trim() ?? "");
  const [city, setCity] = useState(() => (initialAddress && cityIn(initialAddress)) || DEFAULT_CITY);
  const isMilano = city === DEFAULT_CITY;
  const [addressError, setAddressError] = useState("");
  const [geo, setGeo] = useState<Geo>({ status: "idle" });
  const [phase, setPhase] = useState(0);
  const [changeZone, setChangeZone] = useState(false);
  const [zoneOfficial, setZoneOfficial] = useState(false);
  const [sqm, setSqm] = useState("");
  const [sqmError, setSqmError] = useState("");
  const [sqmKind, setSqmKind] = useState<SqmKind>("commerciali");
  const [condition, setCondition] = useState<Condition>("buono");
  const [conditionKnown, setConditionKnown] = useState(false);
  const [floor, setFloor] = useState(1);
  const [lift, setLift] = useState(true);
  const [extras, setExtras] = useState<Extra[]>([]);
  const [outdoorSize, setOutdoorSize] = useState<Partial<Record<Outdoor, OutdoorSize>>>({});
  const [boxIncluded, setBoxIncluded] = useState(true);
  const [energy, setEnergy] = useState<Energy>("non-so");
  const [timing, setTiming] = useState<Timing | "">("");
  // Chi ha già un account (sessione aperta) non rifà la verifica: la valutazione si salva direttamente.
  const [me, setMe] = useState<{ name: string | null } | null>(null);
  const [saveError, setSaveError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [contactError, setContactError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [demo, setDemo] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [reportReady, setReportReady] = useState(false);
  // Lettura con l'AI di annuncio o documenti
  const [docs, setDocs] = useState<DocFile[]>([]);
  const [docError, setDocError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [read, setRead] = useState<Read>({ status: "idle" });
  const [found, setFound] = useState<Partial<Record<Field, true>>>({});
  const [reviewError, setReviewError] = useState("");
  const [details, setDetails] = useState<{
    listingPrice: number | null;
    rooms: number | null;
    bathrooms: number | null;
    heating: Heating;
    condoFees: number | null;
    building: Building;
    sourceNotes: string[];
    photoUrls: string[];
    documents: string[];
  }>({
    listingPrice: null,
    rooms: null,
    bathrooms: null,
    heating: "non-so",
    condoFees: null,
    building: "non-so",
    sourceNotes: [],
    photoUrls: [],
    documents: [],
  });
  const titleRef = useRef<HTMLHeadingElement>(null);

  const flow = FLOWS[mode];
  const step = flow[index];
  const phases = PHASES[mode];
  const phaseIndex = phases.findIndex((ph) => ph.steps.includes(step));
  const stepperPhases = phases.map((ph, i) => ({
    label: ph.label,
    progress: i < phaseIndex ? 1 : i > phaseIndex ? 0 : (ph.steps.indexOf(step) + 1) / ph.steps.length,
  }));
  const questions = mode === "dati" ? flow.filter((x) => !NOT_QUESTIONS.includes(x)) : [];
  const chosenPackage = packages.find((p) => p.id === packageId && p.price > 0);

  useEffect(() => {
    titleRef.current?.focus();
  }, [step]);

  // Analisi dell'indirizzo: ricerca reale, poi le tre conferme compaiono una alla volta.
  const queried = useRef<string | null>(null);
  useEffect(() => {
    const q = `${city}|${address}`;
    if (step !== "analysis" || queried.current === q) return;
    queried.current = q;
    const timers: number[] = [];
    setGeo({ status: "loading" });
    setPhase(0);
    setChangeZone(false);
    fetch(`/api/geocode?q=${encodeURIComponent(address)}&city=${encodeURIComponent(city)}`)
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (queried.current !== q) return;
        if (!r.ok) {
          setGeo({ status: "error", error: json.error ?? "Non riusciamo a trovare l'indirizzo." });
          return;
        }
        const hit = json as GeoHit;
        setGeo({ status: "ok", hit });
        // Zona ufficiale dai confini OMI; se l'indirizzo cade in una zona senza quotazioni residenziali
        // (es. R2, agricola) usiamo la zona residenziale più vicina.
        // Fuori Milano non abbiamo ancora i confini delle zone: si parte da "tutta la città" e si chiede la zona.
        if (city !== DEFAULT_CITY) {
          setZoneId(zonesOfCity(city)[0]?.id ?? "");
          setZoneOfficial(false);
          setChangeZone(true);
        } else {
          const official = hit.omiZone && zones.some((z) => z.id === hit.omiZone) ? hit.omiZone : null;
          setZoneId(official ?? zoneForPoint(hit.lat, hit.lng)?.id ?? "");
          setZoneOfficial(Boolean(official));
        }
        [1, 2, 3].forEach((n) => timers.push(window.setTimeout(() => setPhase(n), n * 550)));
      })
      .catch(() => {
        if (queried.current === q) setGeo({ status: "error", error: "Sei offline. Controlla la connessione e riprova." });
      });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [step, address, city]);

  const result = useMemo(
    () => estimate({ zoneId, sqm: Number(sqm), condition, floor, lift, extras, energy, sqmKind, outdoorSize, boxIncluded }),
    [zoneId, sqm, condition, floor, lift, extras, energy, sqmKind, outdoorSize, boxIncluded],
  );

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((j: { account: { name: string | null } | null }) => setMe(j.account))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  // Dati della casa per il report con l'AI: quelli dati o confermati dal venditore, più quelli letti dall'AI.
  const houseData = () => ({
    address: geo.status === "ok" ? geo.hit.label : address,
    zoneId,
    sqm: Number(sqm),
    sqmKind,
    condition,
    floor,
    lift,
    extras,
    outdoorSize,
    boxIncluded,
    energy,
    listingUrl: mode === "link" ? link : null,
    listingPrice: details.listingPrice,
    rooms: details.rooms,
    bathrooms: details.bathrooms,
    heating: details.heating,
    condoFees: details.condoFees,
    building: details.building,
    sourceNotes: details.sourceNotes,
    photoUrls: details.photoUrls,
  });

  const payload = () => ({
    mode,
    ...houseData(),
    photoUrls: undefined,
    documents: details.documents,
    timing,
    low: result?.low ?? null,
    high: result?.high ?? null,
    package: packageId ?? null,
  });

  async function sendOtp(goNext: boolean) {
    if (!name.trim()) return setContactError("Scrivi il tuo nome.");
    if (!privacy) return setContactError("Per mandarti il codice serve il consenso privacy.");
    setBusy(true);
    setContactError("");
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, privacyConsent: privacy }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setContactError(json.error ?? "Invio non riuscito. Riprova.");
        if (!goNext) setCodeError(json.error ?? "Invio non riuscito. Riprova.");
        return;
      }
      setSentTo(json.phone);
      setDemo(Boolean(json.demo));
      setResendIn(30);
      setCode("");
      setCodeError("");
      if (goNext) next();
    } catch {
      setContactError("Sei offline. Controlla la connessione e riprova.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(value: string) {
    if (value.length !== 6) return setCodeError("Il codice ha 6 cifre.");
    setBusy(true);
    setCodeError("");
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: sentTo,
          code: value,
          name,
          need: chosenPackage ? `Pacchetto ${chosenPackage.name}` : "Valutazione",
          zone: zones.find((z) => z.id === zoneId)?.name,
          payload: payload(),
          house: houseData(),
          privacyConsent: privacy,
          marketingConsent: marketing,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return setCodeError(json.error ?? "Codice non valido.");
      if (typeof json.reportToken === "string") {
        // Serve alla pagina del report con l'AI: dati della casa e permesso firmato, solo per questa scheda.
        try {
          sessionStorage.setItem(
            REPORT_KEY,
            JSON.stringify({ token: json.reportToken, input: houseData(), propertyId: json.propertyId ?? null }),
          );
          setReportReady(true);
        } catch {
          // Navigazione privata senza sessionStorage: il report con l'AI non sarà disponibile.
        }
      }
      // Account creato con la casa appena salvata: si apre subito l'offerta Premium per quella casa
      // (come dopo la consulenza). "Non ora" porta nell'area.
      if (json.account) {
        window.location.assign(typeof json.propertyId === "string" ? `/area/offerta?c=${json.propertyId}` : "/casa?benvenuto=1");
        return;
      }
      next();
    } catch {
      setCodeError("Sei offline. Controlla la connessione e riprova.");
    } finally {
      setBusy(false);
    }
  }

  // Già collegato: salva la casa nell'account e porta nell'area riservata, sulla casa appena salvata.
  async function saveForAccount(t: Timing) {
    setBusy(true);
    setSaveError("");
    try {
      const res = await fetch("/api/casa/salva", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ house: houseData(), payload: { ...payload(), timing: t }, propertyId: casa && casa !== "nuova" ? casa : undefined }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setMe(null);
        return next();
      }
      if (!res.ok) return setSaveError(json.error ?? "Non riusciamo a salvare. Riprova.");
      try {
        sessionStorage.setItem(REPORT_KEY, JSON.stringify({ token: json.reportToken, input: houseData(), propertyId: json.propertyId }));
        setReportReady(true);
      } catch {
        // sessionStorage non disponibile: il report si riprende da "La mia casa"
      }
      if (typeof json.propertyId === "string") {
        // Dall'area si torna a "Valuta" con il risultato. Altrimenti è una casa nuova: ognuna ha il suo piano, si apre l'offerta.
        window.location.assign(casa ? `/area/valuta?fatta=${json.propertyId}` : `/area/offerta?c=${json.propertyId}`);
        return;
      }
      setIndex(flow.indexOf("result"));
    } catch {
      setSaveError("Sei offline. Controlla la connessione e riprova.");
    } finally {
      setBusy(false);
    }
  }

  const next = () => setIndex((i) => Math.min(i + 1, flow.length - 1));
  const back = () => setIndex((i) => Math.max(i - 1, 0));
  const pickAndNext = (fn: () => void) => {
    fn();
    window.setTimeout(next, 180);
  };

  function submitLink() {
    const parsed = parseListingUrl(link);
    if (!parsed.ok) return setLinkError(parsed.error);
    setLinkError("");
    setLink(parsed.url);
    readKey.current = null;
    next();
  }

  async function addDocs(files: FileList | null) {
    if (!files?.length) return;
    setDocError("");
    setPreparing(true);
    const added: DocFile[] = [];
    let used = docs.reduce((t, d) => t + d.size, 0);
    let problem = "";
    for (const file of Array.from(files)) {
      if (docs.length + added.length >= MAX_DOCS) {
        problem = `Puoi caricare al massimo ${MAX_DOCS} file.`;
        break;
      }
      try {
        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        const dataUrl = isPdf ? await readAsDataUrl(file) : await shrinkImage(file, 1800, 0.85);
        const data = dataUrl.split(",")[1] ?? "";
        const size = Math.round((data.length * 3) / 4);
        if (used + size > MAX_DOC_BYTES) {
          problem = "I file superano i 3 MB in tutto. Per le foto dei documenti basta una foto per pagina.";
          continue;
        }
        used += size;
        added.push({ id: crypto.randomUUID(), name: file.name, mediaType: isPdf ? "application/pdf" : "image/jpeg", data, size });
      } catch {
        problem = `Non riusciamo ad aprire ${file.name}. Usa un PDF o una foto JPG.`;
      }
    }
    setDocs((d) => [...d, ...added]);
    setDocError(problem);
    setPreparing(false);
  }

  function switchToQuestions() {
    setMode("dati");
    setIndex(FLOWS.dati.indexOf(address.trim() && /\d/.test(address) ? "sqm" : "address"));
  }

  // Lettura con l'AI quando si arriva al passo "reading".
  const readKey = useRef<string | null>(null);
  useEffect(() => {
    if (step !== "reading") return;
    const key = mode === "link" ? link : docs.map((d) => d.id).join(",");
    if (readKey.current === key) return;
    readKey.current = key;
    setRead({ status: "loading" });
    const body = mode === "link" ? { kind: "link", url: link } : { kind: "documenti", files: docs.map(({ mediaType, data }) => ({ mediaType, data })) };
    fetch("/api/estrai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (readKey.current !== key) return;
        if (!r.ok || !json.data) {
          setRead({ status: "error", error: json.error ?? "La lettura non è riuscita." });
          return;
        }
        applyExtracted(json.data as Extracted);
        setRead({ status: "done" });
        window.setTimeout(() => setIndex((i) => (FLOWS[mode][i] === "reading" ? i + 1 : i)), 700);
      })
      .catch(() => {
        if (readKey.current === key) setRead({ status: "error", error: "Sei offline. Controlla la connessione e riprova." });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, mode, link, docs]);

  function applyExtracted(d: Extracted) {
    const f: Partial<Record<Field, true>> = {};
    if (d.indirizzo) {
      setAddress(d.indirizzo);
      const c = cityIn(d.indirizzo);
      if (c) setCity(c);
      f.address = true;
    }
    if (d.metri_quadri && d.metri_quadri >= 15 && d.metri_quadri <= 1000) {
      setSqm(String(Math.round(d.metri_quadri)));
      setSqmKind(d.tipo_metri === "calpestabili" ? "calpestabili" : d.tipo_metri === "commerciali" ? "commerciali" : "non-so");
      f.sqm = true;
    }
    if (d.piano !== null && d.piano >= 0) {
      setFloor(Math.min(6, Math.round(d.piano)));
      f.floor = true;
    }
    if (d.ascensore !== null) {
      setLift(d.ascensore);
      f.lift = true;
    }
    if (d.stato !== "non_indicato") {
      setCondition(d.stato);
      setConditionKnown(true);
      f.condition = true;
    }
    const ex: Extra[] = [];
    const sizes: Partial<Record<Outdoor, OutdoorSize>> = {};
    const outdoor: [Outdoor, number | null, number, number][] = [
      ["balcone", d.balcone_mq, 5, 12],
      ["terrazzo", d.terrazzo_mq, 15, 40],
      ["giardino", d.giardino_mq, 50, 150],
    ];
    for (const [o, mq, s, m] of outdoor) {
      if (mq === null || mq <= 0) continue;
      ex.push(o);
      sizes[o] = mq <= s ? "s" : mq <= m ? "m" : "l";
    }
    if (d.box) ex.push("box");
    if (d.cantina) ex.push("cantina");
    if ([d.balcone_mq, d.terrazzo_mq, d.giardino_mq, d.box, d.cantina].some((v) => v !== null)) {
      setExtras(ex);
      setOutdoorSize(sizes);
      f.extras = true;
    }
    const letter = d.classe_energetica?.trim().charAt(0).toUpperCase();
    if (letter && "ABCDEFG".includes(letter)) {
      setEnergy("AB".includes(letter) ? "alta" : "CD".includes(letter) ? "media" : "bassa");
      f.energy = true;
    }
    const y = d.anno_costruzione;
    const owners = d.intestatari && d.intestatari > 1 ? `Risultano ${d.intestatari} proprietari: per vendere servono le firme di tutti.` : null;
    setDetails({
      listingPrice: d.prezzo_richiesto,
      rooms: d.locali,
      bathrooms: d.bagni,
      heating: d.riscaldamento === "non_indicato" ? "non-so" : d.riscaldamento,
      condoFees: d.spese_condominiali_mese,
      building: !y ? "non-so" : y < 1945 ? "epoca" : y < 1990 ? "1945-1990" : y < 2010 ? "1990-2010" : "dopo-2010",
      sourceNotes: [...d.note, owners].filter((x): x is string => Boolean(x)).slice(0, 6),
      photoUrls: d.foto_urls.slice(0, 8),
      documents: d.documenti_riconosciuti,
    });
    setFound(f);
  }

  function submitReview() {
    const v = address.trim();
    const n = Number(sqm);
    if (v.length < 4 || !/\d/.test(v)) return setReviewError("Controlla l'indirizzo: servono via e numero civico.");
    if (!sqm || n < 15 || n > 1000) return setReviewError("Controlla i metri quadri: un numero tra 15 e 1000.");
    if (!conditionKnown) return setReviewError("Scegli com'è messa la casa.");
    setReviewError("");
    setGeo({ status: "idle" });
    queried.current = null;
    next();
  }
  function submitAddress() {
    const v = address.trim();
    if (v.length < 4) return setAddressError("Scrivi via e numero civico.");
    if (!/\d/.test(v)) return setAddressError("Aggiungi il numero civico: serve per trovare la casa giusta.");
    setAddressError("");
    setGeo({ status: "idle" });
    queried.current = null;
    next();
  }
  function submitSqm() {
    const n = Number(sqm);
    if (!sqm || n < 15 || n > 1000) return setSqmError("Inserisci un numero tra 15 e 1000.");
    setSqmError("");
    next();
  }
  const bumpSqm = (d: number) => setSqm((s) => String(Math.min(1000, Math.max(15, (Number(s) || 70) + d))));
  const toggleExtra = (e: Extra) => setExtras((xs) => (xs.includes(e) ? xs.filter((x) => x !== e) : [...xs, e]));
  const sourceTag = mode === "link" ? "Dall'annuncio" : "Dai documenti";

  const zone = zones.find((z) => z.id === zoneId);
  const stepNumber = questions.includes(step) ? questions.indexOf(step) + 1 : null;

  return (
    <div className="flow">
      <div className="flow-top">
        <Link href="/" aria-label="Ediligo, torna alla home" className="logo">
          <Logo />
        </Link>
        {step === "start" ? (
          <p className="flow-top-title">Valutazione gratuita</p>
        ) : (
          <Stepper phases={stepperPhases} current={phaseIndex} />
        )}
        <Link href={casa ? "/area/valuta" : "/"} className="icon-btn" aria-label="Esci">
          <Icon name="close" />
        </Link>
      </div>

      <main className="flow-body" id="contenuto">
        <div className="q" key={step}>
          {stepNumber !== null && (
            <p className="q-step">
              Domanda {stepNumber} di {questions.length}
            </p>
          )}

          {step === "start" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Come vuoi partire?
              </h1>
              <p className="sub">
                {chosenPackage
                  ? `Partiamo dalla valutazione, poi attiviamo il piano ${chosenPackage.name}.`
                  : "Tre strade, stesso risultato: il valore di casa tua in pochi minuti. Gratis, con un account gratuito alla fine."}
              </p>
              <div className="q-body ways-grid">
                {startWays.map((w) => (
                  <button key={w.mode} type="button" className="way-card" onClick={() => pickAndNext(() => setMode(w.mode))}>
                    <span className="way-media">
                      <Image src={w.src} alt="" fill sizes="(max-width: 760px) 100vw, 300px" />
                      <span className="way-badge" style={{ background: w.bg, color: w.ink }}>
                        <Icon name={w.icon} size={20} />
                      </span>
                    </span>
                    <span className="way-body">
                      <strong>{w.title}</strong>
                      <span>{w.text}</span>
                      <span className="way-time">{w.time}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === "link" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitLink();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Incolla il link del tuo annuncio
              </h1>
              <p className="sub">
                Lo apriamo noi e prendiamo metri quadri, piano, stato e foto. Poi ti facciamo vedere cosa abbiamo trovato,
                prima di calcolare.
              </p>
              <div className="q-body field">
                <label htmlFor="link">Link dell&apos;annuncio</label>
                <input
                  id="link"
                  className="input"
                  inputMode="url"
                  placeholder="https://www.immobiliare.it/annunci/…"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  aria-invalid={linkError ? true : undefined}
                  aria-describedby={linkError ? "link-err" : undefined}
                />
                {linkError && (
                  <p className="err" id="link-err">
                    {linkError}
                  </p>
                )}
              </div>
              <Actions onBack={back} nextLabel="Leggi l'annuncio" />
            </form>
          )}

          {step === "docs" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!docs.length) return setDocError("Carica almeno un documento.");
                readKey.current = null;
                next();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Carica i documenti della casa
              </h1>
              <p className="sub">
                Visura catastale, planimetria o APE: anche solo uno. PDF o foto fatte col telefono, fino a {MAX_DOCS} file.
              </p>
              <div className="q-body">
                <label className={`photo-drop${preparing ? " busy" : ""}`}>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    multiple
                    onChange={(e) => {
                      addDocs(e.target.files);
                      e.target.value = "";
                    }}
                    disabled={preparing || docs.length >= MAX_DOCS}
                  />
                  <Icon name="doc" size={24} />
                  <strong>{preparing ? "Preparo i file…" : docs.length ? "Aggiungi un altro file" : "Scegli i file"}</strong>
                  <span>
                    {docs.length} di {MAX_DOCS} · massimo 3 MB in tutto
                  </span>
                </label>
                {docs.length > 0 && (
                  <ul className="doc-list">
                    {docs.map((d) => (
                      <li key={d.id}>
                        <span className="doc-kind">{d.mediaType === "application/pdf" ? "PDF" : "Foto"}</span>
                        <span className="doc-name">{d.name}</span>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Togli ${d.name}`}
                          onClick={() => setDocs((ds) => ds.filter((x) => x.id !== d.id))}
                        >
                          <Icon name="close" size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {docError && (
                  <p className="err" role="alert">
                    {docError}
                  </p>
                )}
                <dl className="doc-help">
                  <div>
                    <dt>Visura catastale</dt>
                    <dd>Metri quadri ufficiali, categoria, proprietari. Si scarica gratis dall&apos;area riservata dell&apos;Agenzia delle Entrate.</dd>
                  </div>
                  <div>
                    <dt>Planimetria</dt>
                    <dd>Stanze, bagni, balconi e cantina. Di solito è allegata al rogito.</dd>
                  </div>
                  <div>
                    <dt>APE</dt>
                    <dd>Classe energetica e scadenza. Ti diciamo se va rifatto.</dd>
                  </div>
                </dl>
                <p className="small muted" style={{ marginTop: "1rem" }}>
                  I documenti servono solo a leggere i dati della casa: non li salviamo e non teniamo nomi o codici fiscali.
                </p>
              </div>
              <div className="q-actions">
                <button type="button" className="icon-btn" onClick={back} aria-label="Indietro">
                  <Icon name="back" />
                </button>
                <button type="submit" className="btn btn-blue" disabled={preparing || !docs.length}>
                  Leggi i documenti
                </button>
              </div>
            </form>
          )}

          {step === "reading" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                {read.status === "error"
                  ? mode === "link"
                    ? "Non riusciamo a leggere l'annuncio"
                    : "Non riusciamo a leggere i documenti"
                  : read.status === "done"
                    ? "Fatto. Ora controlla"
                    : mode === "link"
                      ? "Sto leggendo l'annuncio…"
                      : "Sto leggendo i documenti…"}
              </h1>
              {read.status === "error" ? (
                <>
                  <p className="sub">{read.error} Nessun problema: rispondi a qualche domanda, ci vogliono 2 minuti.</p>
                  <div className="q-actions">
                    <button type="button" className="btn btn-blue" onClick={switchToQuestions}>
                      Rispondo alle domande
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => {
                        readKey.current = null;
                        setRead({ status: "idle" });
                        back();
                      }}
                    >
                      {mode === "link" ? "Cambia link" : "Cambia file"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="sub">Di solito ci vogliono 20–40 secondi.</p>
                  <ul className="analysis" aria-live="polite">
                    <AnalysisRow done={read.status === "done"} label={mode === "link" ? "Annuncio" : "Documenti"} value={mode === "link" ? "Apro la pagina" : `${docs.length} file`} />
                    <AnalysisRow done={read.status === "done"} label="Dati della casa" value="Metri quadri, piano, stato, spazi esterni" />
                    <AnalysisRow done={read.status === "done"} label="Da controllare" value={mode === "link" ? "Prezzo richiesto e foto" : "APE, proprietari, categoria catastale"} />
                  </ul>
                </>
              )}
            </>
          )}

          {step === "review" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitReview();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Ecco cosa abbiamo trovato
              </h1>
              <p className="sub">
                Controlla e correggi quello che non torna. Completa le righe segnate: senza quelle la stima è meno precisa.
              </p>
              {details.documents.length > 0 && (
                <p className="small muted" style={{ marginTop: "0.75rem" }}>
                  Letto: {details.documents.join(", ")}.
                </p>
              )}

              <div className="q-body review">
                <ReviewRow label="Indirizzo" tag={found.address ? sourceTag : null} htmlFor="rv-address">
                  <input
                    id="rv-address"
                    className="input"
                    autoComplete="street-address"
                    placeholder="Via e numero civico"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </ReviewRow>

                <ReviewRow label="Metri quadri" tag={found.sqm ? sourceTag : null} htmlFor="rv-sqm">
                  <div className="review-inline">
                    <input
                      id="rv-sqm"
                      className="input review-num"
                      inputMode="numeric"
                      value={sqm}
                      onChange={(e) => setSqm(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    />
                    <span className="unit-sm">m²</span>
                  </div>
                  <div className="chips chips-sm" role="radiogroup" aria-label="Che metri sono">
                    {sqmKindOptions.map(([v, label]) => (
                      <button key={v} type="button" role="radio" aria-checked={sqmKind === v} className="chip" onClick={() => setSqmKind(v)}>
                        {label}
                      </button>
                    ))}
                  </div>
                </ReviewRow>

                <ReviewRow label="Stato" tag={found.condition ? sourceTag : "Da completare"} missing={!conditionKnown}>
                  <div className="chips chips-sm" role="radiogroup" aria-label="Stato della casa">
                    {conditionOptions.map(([v, label]) => (
                      <button
                        key={v}
                        type="button"
                        role="radio"
                        aria-checked={conditionKnown && condition === v}
                        className="chip"
                        onClick={() => {
                          setCondition(v);
                          setConditionKnown(true);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </ReviewRow>

                <ReviewRow label="Piano" tag={found.floor ? sourceTag : "Da controllare"}>
                  <div className="chips chips-sm" role="radiogroup" aria-label="Piano">
                    {["Terra", "1", "2", "3", "4", "5", "6+"].map((label, i) => (
                      <button key={label} type="button" role="radio" aria-checked={floor === i} className="chip" onClick={() => setFloor(i)}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="chips chips-sm" role="radiogroup" aria-label="Ascensore">
                    <button type="button" role="radio" aria-checked={lift} className="chip" onClick={() => setLift(true)}>
                      Con ascensore
                    </button>
                    <button type="button" role="radio" aria-checked={!lift} className="chip" onClick={() => setLift(false)}>
                      Senza ascensore
                    </button>
                  </div>
                </ReviewRow>

                <ReviewRow label="In più" tag={found.extras ? sourceTag : "Da controllare"}>
                  <ExtrasPicker
                    extras={extras}
                    toggle={toggleExtra}
                    outdoorSize={outdoorSize}
                    setOutdoorSize={setOutdoorSize}
                    boxIncluded={boxIncluded}
                    setBoxIncluded={setBoxIncluded}
                    small
                  />
                </ReviewRow>

                <ReviewRow label="Classe energetica" tag={found.energy ? sourceTag : "Da controllare"}>
                  <div className="chips chips-sm" role="radiogroup" aria-label="Classe energetica">
                    {energyOptions.map(([v, label]) => (
                      <button key={v} type="button" role="radio" aria-checked={energy === v} className="chip" onClick={() => setEnergy(v)}>
                        {label}
                      </button>
                    ))}
                  </div>
                </ReviewRow>
              </div>

              {(details.sourceNotes.length > 0 || details.listingPrice) && (
                <div className="review-notes">
                  <h2>Da sapere</h2>
                  <ul>
                    {details.listingPrice && <li>Prezzo richiesto nell&apos;annuncio: {euro(details.listingPrice)}. Lo confrontiamo con la stima.</li>}
                    {details.sourceNotes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {reviewError && (
                <p className="err" role="alert">
                  {reviewError}
                </p>
              )}
              <Actions
                onBack={() => {
                  readKey.current = null;
                  setRead({ status: "idle" });
                  setIndex(flow.indexOf("reading") - 1);
                }}
                nextLabel="I dati sono giusti"
              />
            </form>
          )}

          {step === "address" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitAddress();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Dov&apos;è la casa?
              </h1>
              <p className="sub">Città, via e numero civico. Li usiamo per trovare la zona e i prezzi delle case vicine.</p>
              <div className="q-body field">
                <label htmlFor="city">Città</label>
                <select id="city" className="select" value={city} onChange={(e) => setCity(e.target.value)}>
                  {cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.prov})
                    </option>
                  ))}
                </select>
                <p className="small muted">Per ora copriamo i comuni capoluogo di provincia.</p>
              </div>
              <div className="q-body field">
                <label htmlFor="address">Indirizzo</label>
                <div className="address-box">
                  <span className="address-pin" aria-hidden="true">
                    <Icon name="pin" size={22} />
                  </span>
                  <input
                    id="address"
                    className="input input-address"
                    autoComplete="street-address"
                    placeholder="Via Giovanni Pacini 11"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    aria-invalid={addressError ? true : undefined}
                    aria-describedby={addressError ? "address-err" : undefined}
                  />
                </div>
                {addressError && (
                  <p className="err" id="address-err">
                    {addressError}
                  </p>
                )}
              </div>
              <Actions onBack={back} nextLabel="Analizza l'indirizzo" />
            </form>
          )}

          {step === "analysis" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                {geo.status === "error" ? "Non troviamo l'indirizzo" : phase >= 3 ? "Ecco cosa abbiamo trovato" : "Stiamo analizzando l'indirizzo…"}
              </h1>
              {geo.status === "error" ? (
                <>
                  <p className="sub">{geo.error}</p>
                  <div className="q-actions">
                    <button type="button" className="btn btn-blue" onClick={back}>
                      Correggi l&apos;indirizzo
                    </button>
                    <button type="button" className="btn btn-soft" onClick={() => setChangeZone(true)}>
                      Scegli la zona a mano
                    </button>
                  </div>
                </>
              ) : (
                <ul className="analysis" aria-live="polite">
                  <AnalysisRow done={phase >= 1} label="Indirizzo" value={geo.status === "ok" ? geo.hit.label : "Cerco l'indirizzo"} />
                  <AnalysisRow
                    done={phase >= 2}
                    label="Zona"
                    value={phase >= 2 && zone ? (isMilano ? `${zone.id}, ${zone.name}` : zone.name) : "Individuo la zona"}
                  />
                  <AnalysisRow
                    done={phase >= 3}
                    label="Prezzi di zona"
                    value={phase >= 3 && zone ? `${euro(zone.min)} – ${euro(zone.max)} al m², ${zoneSource.label}` : "Recupero i prezzi"}
                  />
                  {zone && zoneTrend(zone, 5) && (
                    <AnalysisRow
                      done={phase >= 3}
                      label="Andamento della zona"
                      value={phase >= 3 ? `${signPct(zoneTrend(zone, 5)!.pct)} in 5 anni (OMI)` : "Calcolo l'andamento"}
                    />
                  )}
                </ul>
              )}

              {(changeZone || geo.status === "error") && (
                <div className="q-body field" style={{ marginTop: "1.5rem" }}>
                  <label htmlFor="zone-pick">{isMilano ? "Zona OMI" : `In che zona di ${city} è la casa?`}</label>
                  {!isMilano && (
                    <p className="small muted">
                      Scegli il quartiere dall&apos;elenco delle zone OMI. Se non lo sai, lascia &quot;Tutta la città&quot;: la stima sarà più larga.
                    </p>
                  )}
                  <select
                    id="zone-pick"
                    className="select"
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                  >
                    <option value="">Scegli la zona</option>
                    {zonesOfCity(city).map((z) => (
                      <option key={z.id} value={z.id}>
                        {isMilano ? `${z.id}, ${z.name}` : z.id.endsWith("-tutta") ? z.name : `${z.name} (${z.areas.replace("Zona OMI ", "")})`}
                      </option>
                    ))}
                  </select>
                  <div className="q-actions">
                    <button
                      type="button"
                      className="btn btn-blue"
                      disabled={!zoneId}
                      onClick={() => {
                        setChangeZone(false);
                        if (geo.status === "error") next();
                      }}
                    >
                      Usa questa zona
                    </button>
                  </div>
                </div>
              )}

              {geo.status === "ok" && phase >= 3 && !changeZone && (
                <div className="q-actions">
                  <button type="button" className="icon-btn" onClick={back} aria-label="Indietro">
                    <Icon name="back" />
                  </button>
                  <button type="button" className="btn btn-blue" onClick={next}>
                    Continua
                  </button>
                  <button type="button" className="btn btn-soft" onClick={() => setChangeZone(true)}>
                    Non è la zona giusta
                  </button>
                </div>
              )}
              {geo.status === "ok" && phase >= 3 && (
                <p className="small muted" style={{ marginTop: "1.5rem" }}>
                  {zoneOfficial
                    ? "Zona OMI ufficiale, dai confini dell'Agenzia delle Entrate (Comune di Milano, CC BY 4.0)."
                    : isMilano
                      ? "Zona stimata dalla posizione: controlla che sia giusta."
                      : `Zona OMI di ${city} scelta da te. Quotazioni dell'Agenzia delle Entrate.`}{" "}
                  Indirizzi © OpenStreetMap.
                </p>
              )}
            </>
          )}

          {step === "sqm" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitSqm();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Quanti metri quadri?
              </h1>
              <p className="sub">Va bene anche a occhio. Dicci solo da dove viene il numero: cambia il calcolo.</p>
              <div className="q-body unit-row">
                <label htmlFor="sqm" className="sr-only" style={{ position: "absolute", left: -9999 }}>
                  Metri quadri
                </label>
                <input
                  id="sqm"
                  className="input input-xl"
                  inputMode="numeric"
                  placeholder="70"
                  value={sqm}
                  onChange={(e) => setSqm(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  aria-invalid={sqmError ? true : undefined}
                  aria-describedby={sqmError ? "sqm-err" : undefined}
                />
                <span className="unit">m²</span>
                <span className="stepper">
                  <button type="button" className="icon-btn" onClick={() => bumpSqm(-5)} aria-label="Meno 5 metri quadri">
                    −
                  </button>
                  <button type="button" className="icon-btn" onClick={() => bumpSqm(5)} aria-label="Più 5 metri quadri">
                    +
                  </button>
                </span>
              </div>
              {sqmError && (
                <p className="err" id="sqm-err">
                  {sqmError}
                </p>
              )}
              <p className="q-label">Che metri sono?</p>
              <div className="chips" role="radiogroup" aria-label="Che metri sono">
                {sqmKindOptions.map(([v, label]) => (
                  <button key={v} type="button" role="radio" aria-checked={sqmKind === v} className="chip" onClick={() => setSqmKind(v)}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="small muted" style={{ marginTop: "0.75rem" }}>
                {sqmKind === "calpestabili"
                  ? "Aggiungiamo noi muri, balconi e cantina con i pesi usati per le compravendite."
                  : "Visura e annunci riportano i metri commerciali: comprendono già muri, balconi e cantina."}
              </p>
              <Actions onBack={back} />
            </form>
          )}

          {step === "condition" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Com&apos;è messa la casa?
              </h1>
              <div className="q-body choices two" role="radiogroup" aria-label="Stato della casa">
                {conditionOptions.map(([v, label, hint]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={condition === v}
                    className="choice"
                    onClick={() =>
                      pickAndNext(() => {
                        setCondition(v);
                        setConditionKnown(true);
                      })
                    }
                  >
                    <strong>{label}</strong>
                    <span>{hint}</span>
                  </button>
                ))}
              </div>
              <Actions onBack={back} hideNext />
            </>
          )}

          {step === "floor" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                A che piano?
              </h1>
              <div className="q-body">
                <div className="chips" role="radiogroup" aria-label="Piano">
                  {["Terra", "1", "2", "3", "4", "5", "6+"].map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={floor === i}
                      className="chip"
                      onClick={() => setFloor(i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p style={{ margin: "1.75rem 0 0.75rem", fontWeight: 600 }}>C&apos;è l&apos;ascensore?</p>
                <div className="chips" role="radiogroup" aria-label="Ascensore">
                  <button type="button" role="radio" aria-checked={lift} className="chip" onClick={() => setLift(true)}>
                    Sì
                  </button>
                  <button type="button" role="radio" aria-checked={!lift} className="chip" onClick={() => setLift(false)}>
                    No
                  </button>
                </div>
              </div>
              <Actions onBack={back} />
            </form>
          )}

          {step === "extras" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Cosa c&apos;è in più?
              </h1>
              <p className="sub">Scegli tutto quello che c&apos;è. Per gli spazi esterni ti chiediamo anche quanto sono grandi.</p>
              <div className="q-body">
                <ExtrasPicker
                  extras={extras}
                  toggle={toggleExtra}
                  outdoorSize={outdoorSize}
                  setOutdoorSize={setOutdoorSize}
                  boxIncluded={boxIncluded}
                  setBoxIncluded={setBoxIncluded}
                />
              </div>
              <Actions onBack={back} nextLabel={extras.length ? "Continua" : "Niente di questo"} />
            </form>
          )}

          {step === "energy" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Che classe energetica ha?
              </h1>
              <p className="sub">La trovi sull&apos;APE. Se non lo sai, nessun problema: lo controlliamo dopo.</p>
              <div className="q-body choices two" role="radiogroup" aria-label="Classe energetica">
                {energyOptions.map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={energy === v}
                    className="choice"
                    onClick={() => pickAndNext(() => setEnergy(v))}
                  >
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
              <Actions onBack={back} hideNext />
            </>
          )}

          {step === "timing" && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Quando vorresti vendere?
              </h1>
              <p className="sub">
                Ultima domanda. Ci aiuta a darti i consigli giusti.
                {me && " Sei già collegato: salviamo la valutazione nel tuo account."}
              </p>
              {saveError && (
                <p className="err" role="alert">
                  {saveError}
                </p>
              )}
              <div className="q-body choices two" role="radiogroup" aria-label="Quando vuoi vendere">
                {timingOptions.map(([v, label, hint]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={timing === v}
                    className="choice"
                    disabled={busy}
                    onClick={() => {
                      setTiming(v);
                      if (me) saveForAccount(v);
                      else window.setTimeout(next, 180);
                    }}
                  >
                    <strong>{label}</strong>
                    <span>{hint}</span>
                  </button>
                ))}
              </div>
              <Actions onBack={back} hideNext />
            </>
          )}

          {step === "contact" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendOtp(true);
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                La tua valutazione è pronta
              </h1>
              <p className="sub">
                Crea il tuo account gratuito con il cellulare per vederla. Niente password: ti mandiamo un codice SMS e
                hai la tua area riservata con la valutazione salvata e il report completo.
              </p>

              <div className="teaser account-teaser" aria-hidden="true">
                <div className="label">Valore di mercato stimato</div>
                <div className="teaser-value">000–000 mila €</div>
                <ul className="teaser-list">
                  <li>
                    <Icon name="check" size={14} stroke={3} /> Prezzo d&apos;annuncio consigliato
                  </li>
                  <li>
                    <Icon name="check" size={14} stroke={3} /> Report completo con l&apos;AI: case a confronto e mercato del
                    quartiere
                  </li>
                  <li>
                    <Icon name="check" size={14} stroke={3} /> Quanto ti resta in tasca, con e senza agenzia
                  </li>
                  <li>
                    <Icon name="check" size={14} stroke={3} /> La tua area con le valutazioni salvate
                  </li>
                </ul>
                <div className="teaser-lock">
                  <Icon name="lock" size={18} />
                  Crea un account gratuito per accedere al report completo
                </div>
              </div>

              <div className="q-body form">
                <div className="field">
                  <label htmlFor="c-name">Nome</label>
                  <input id="c-name" className="input" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
                </div>
                <div className="field">
                  <label htmlFor="c-phone">Cellulare</label>
                  <div className="phone-box">
                    <span className="phone-prefix" aria-hidden="true">
                      +39
                    </span>
                    <input
                      id="c-phone"
                      className="input input-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="347 123 4567"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      aria-describedby={contactError ? "c-err" : undefined}
                    />
                  </div>
                </div>
                <label className="consent full">
                  <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
                  <span>
                    Ho letto l&apos;
                    <Link href="/privacy" target="_blank">
                      informativa privacy
                    </Link>{" "}
                    e voglio ricevere la valutazione ed essere richiamato per questa richiesta.
                  </span>
                </label>
                <label className="consent full">
                  <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
                  <span>Facoltativo: mandatemi consigli e offerte di Ediligo. Posso disiscrivermi quando voglio.</span>
                </label>
                {contactError && (
                  <p className="err full" id="c-err" role="alert">
                    {contactError}
                  </p>
                )}
              </div>
              <div className="q-actions">
                <button type="button" className="icon-btn" onClick={back} aria-label="Indietro">
                  <Icon name="back" />
                </button>
                <button type="submit" className="btn btn-blue btn-lg" disabled={busy}>
                  {busy ? "Invio in corso" : "Crea account gratis"}
                </button>
              </div>
              <p className="small muted" style={{ marginTop: "1rem" }}>
                Niente spam e niente agenzie: ti chiamiamo noi una volta, poi decidi tu.
              </p>
            </form>
          )}

          {step === "otp" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                verifyOtp(code);
              }}
            >
              <h1 ref={titleRef} tabIndex={-1}>
                Inserisci il codice
              </h1>
              <p className="sub">
                L&apos;abbiamo mandato via SMS al {fmtPhone(sentTo)}.
              </p>
              {demo && (
                <p className="notice">Modalità prova: gli SMS non sono ancora attivi. Usa il codice 123456.</p>
              )}
              <div className="q-body">
                <label htmlFor="otp" className="small" style={{ fontWeight: 600, display: "block", marginBottom: "0.5rem" }}>
                  Codice di 6 cifre
                </label>
                <input
                  id="otp"
                  className="input input-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                    setCode(v);
                    if (v.length === 6) verifyOtp(v);
                  }}
                  aria-invalid={codeError ? true : undefined}
                  aria-describedby={codeError ? "otp-err" : undefined}
                />
                {codeError && (
                  <p className="err" id="otp-err" role="alert">
                    {codeError}
                  </p>
                )}
              </div>
              <div className="q-actions">
                <button type="button" className="icon-btn" onClick={back} aria-label="Cambia numero">
                  <Icon name="back" />
                </button>
                <button type="submit" className="btn btn-blue" disabled={busy || code.length !== 6}>
                  {busy ? "Creo il tuo account" : "Verifica e entra nella tua area"}
                </button>
                <button type="button" className="btn btn-soft" disabled={resendIn > 0 || busy} onClick={() => sendOtp(false)}>
                  {resendIn > 0 ? `Invia di nuovo tra ${resendIn}s` : "Invia di nuovo"}
                </button>
              </div>
            </form>
          )}

          {step === "result" && result && (
            <>
              <h1 ref={titleRef} tabIndex={-1}>
                Ecco quanto vale casa tua
              </h1>
              <p className="sub">
                {sqm} m² in {geo.status === "ok" ? geo.hit.label : `zona ${zone?.name}`}. Ti mostriamo anche come ci
                siamo arrivati.
              </p>

              <div className="result-hero">
                <div className="label">Valore di mercato stimato</div>
                <div className="result-value">
                  {Math.round(result.low / 1000)}–{Math.round(result.high / 1000)} mila €
                </div>
                <div className="range">
                  <i
                    style={{
                      left: `${Math.min(95, Math.max(5, ((result.listingPrice - result.low) / Math.max(1, result.high - result.low)) * 100))}%`,
                    }}
                  />
                </div>
                <div className="range-legend">
                  <span>{euro(result.low)}</span>
                  <span>Annuncio consigliato: {euro(result.listingPrice)}</span>
                  <span>{euro(result.high)}</span>
                </div>
              </div>

              <div className="result-list">
                <div>
                  <span>Zona OMI {result.zone.id}</span>
                  <span>{result.zone.name}</span>
                </div>
                <div>
                  <span>{result.baseLabel}</span>
                  <span>
                    {euro(result.baseMin)} – {euro(result.baseMax)} al m²
                  </span>
                </div>
                {result.adjustments.map((a) => (
                  <div key={a.label}>
                    <span>{a.label}</span>
                    <span>{`${a.pct > 0 ? "+" : "−"}${Math.abs(Math.round(a.pct * 100))}%`}</span>
                  </div>
                ))}
                <div className="em">
                  <span>Prezzo al m² di casa tua</span>
                  <span>
                    {euro(result.sqmLow)} – {euro(result.sqmHigh)}
                  </span>
                </div>
                <div>
                  <span>
                    Superficie commerciale
                    {result.area.rows.length > 1 && (
                      <span className="result-sub">
                        {result.area.rows.map((r) => `${r.label} ${r.sqm} m²${r.weight < 1 ? ` al ${Math.round(r.weight * 100)}%` : ""}`).join(" + ")}
                      </span>
                    )}
                  </span>
                  <span>{result.area.total} m²</span>
                </div>
                {result.boxValue > 0 && (
                  <div>
                    <span>Box o posto auto, compreso</span>
                    <span>+ {euro(result.boxValue)}</span>
                  </div>
                )}
                {result.boxSeparate && (
                  <div>
                    <span>Box venduto a parte</span>
                    <span>non compreso</span>
                  </div>
                )}
              </div>

              {details.listingPrice && (
                <p className="notice" style={{ background: "var(--sky)", color: "var(--sky-ink)" }}>
                  Il tuo annuncio chiede {euro(details.listingPrice)}:{" "}
                  {details.listingPrice > result.listingPrice * 1.05
                    ? "è sopra il prezzo che ti consigliamo. Rischi di restare online a lungo."
                    : details.listingPrice < result.low
                      ? "è sotto la forchetta stimata. Potresti chiedere di più."
                      : "è in linea con la nostra stima."}
                </p>
              )}
              {details.sourceNotes.length > 0 && (
                <div className="review-notes">
                  <h2>{mode === "link" ? "Dall'annuncio" : "Dai documenti"}, da tenere d&apos;occhio</h2>
                  <ul>
                    {details.sourceNotes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                  <p className="small">Con il Supporto Completo controlliamo tutti i documenti e ti diciamo cosa manca per il rogito.</p>
                </div>
              )}
              {zoneTrend(result.zone, 5) && (
                <p className="notice" style={{ background: "var(--mint)", color: "var(--mint-ink)" }}>
                  Nella tua zona i prezzi OMI sono {trendText(zoneTrend(result.zone, 5)!.pct)} negli ultimi 5 anni
                  {zoneTrend(result.zone, 1) ? ` e ${trendText(zoneTrend(result.zone, 1)!.pct)} nell'ultimo anno` : ""}.
                </p>
              )}
              {!zoneSource.isSample && (
                <p className="small muted" style={{ marginTop: "0.75rem" }}>
                  Fonte: quotazioni OMI dell&apos;Agenzia delle Entrate, {zoneSource.label.replace("Dati OMI ", "semestre ")}, abitazioni
                  civili.{isMilano ? " Confini delle zone: Comune di Milano, CC BY 4.0." : ""} È una stima, non una perizia.
                </p>
              )}
              {zoneSource.isSample && (
                <p className="notice">
                  Versione di prova: i prezzi di zona sono valori di esempio, non ancora i dati OMI ufficiali. Non usare
                  questa cifra per decidere il prezzo.
                </p>
              )}

              {reportReady && (
                <div className="ai-cta">
                  <span className="callback-ico" aria-hidden="true">
                    <Icon name="spark" size={22} />
                  </span>
                  <div>
                    <h2>Vuoi una stima più precisa? Gratis</h2>
                    <p>
                      {details.photoUrls.length
                        ? "Usiamo le foto del tuo annuncio: l'AI guarda lo stato della casa, la confronta con gli annunci simili in zona e ti scrive un report con prezzo consigliato, strategia e tempi di vendita."
                        : "Carica qualche foto: l'AI guarda lo stato della casa, la confronta con gli annunci simili in zona e ti scrive un report con prezzo consigliato, strategia e tempi di vendita."}
                    </p>
                    <Link href="/report" className="btn btn-blue" style={{ marginTop: "1rem" }}>
                      {details.photoUrls.length ? "Prepara il mio report" : "Carica le foto e ricevi il report"}
                    </Link>
                  </div>
                </div>
              )}

              <div className="callback">
                <span className="callback-ico" aria-hidden="true">
                  <Icon name="phone" size={22} />
                </span>
                <div>
                  <h2>Ti chiamiamo entro un giorno lavorativo</h2>
                  <p>
                    {chosenPackage
                      ? `Un nostro esperto ti chiama al ${fmtPhone(sentTo)} per attivare il piano ${chosenPackage.name}.`
                      : `Un nostro esperto ti chiama al ${fmtPhone(sentTo)} con il report completo: compravendite vicine e prezzo d'annuncio ragionato. Gratis.`}
                  </p>
                </div>
              </div>

              <div className="next-grid">
                <Link href="/#prezzi" className="btn btn-ink">
                  Guarda i piani
                </Link>
                <Link href="/#provvigione" className="btn btn-soft">
                  Calcola quanto risparmi
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

const trendText = (pct: number) =>
  pct >= 0 ? `saliti del ${Math.round(pct * 100)}%` : `scesi del ${Math.abs(Math.round(pct * 100))}%`;

const signPct = (pct: number) => `${pct >= 0 ? "+" : "−"}${Math.abs(Math.round(pct * 100))}%`;

const fmtPhone = (p: string) => p.replace(/^\+39(\d{3})(\d{3})(\d+)$/, "+39 $1 $2 $3");

// Legge un file come data URL (per i PDF, che si mandano così come sono).
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

// Ridimensiona una foto nel browser (JPEG): meno dati da inviare, testo dei documenti ancora leggibile.
async function shrinkImage(file: File, maxSide: number, quality: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

function ReviewRow({
  label,
  tag,
  missing,
  htmlFor,
  children,
}: {
  label: string;
  tag: string | null;
  missing?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`review-row${missing ? " missing" : ""}`}>
      <div className="review-head">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
        {tag && <span className={`review-tag ${missing ? "todo" : /^(Dall'|Dai )/.test(tag) ? "ai" : "check"}`}>{missing ? "Da completare" : tag}</span>}
      </div>
      <div className="review-body">{children}</div>
    </div>
  );
}

function ExtrasPicker({
  extras,
  toggle,
  outdoorSize,
  setOutdoorSize,
  boxIncluded,
  setBoxIncluded,
  small,
}: {
  extras: Extra[];
  toggle: (e: Extra) => void;
  outdoorSize: Partial<Record<Outdoor, OutdoorSize>>;
  setOutdoorSize: (fn: (s: Partial<Record<Outdoor, OutdoorSize>>) => Partial<Record<Outdoor, OutdoorSize>>) => void;
  boxIncluded: boolean;
  setBoxIncluded: (v: boolean) => void;
  small?: boolean;
}) {
  const outdoorOn = (["balcone", "terrazzo", "giardino"] as Outdoor[]).filter((o) => extras.includes(o));
  return (
    <>
      <div className={`chips${small ? " chips-sm" : ""}`}>
        {extraOptions.map(([v, label]) => (
          <button key={v} type="button" aria-pressed={extras.includes(v)} className="chip" onClick={() => toggle(v)}>
            {label}
          </button>
        ))}
      </div>
      {(outdoorOn.length > 0 || extras.includes("box")) && (
        <div className="extra-details">
          {outdoorOn.map((o) => (
            <div key={o} className="extra-detail">
              <span>{outdoorLabel[o]}, quanto in tutto?</span>
              <div className="chips chips-sm" role="radiogroup" aria-label={`Grandezza: ${outdoorLabel[o]}`}>
                {(["s", "m", "l"] as OutdoorSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={(outdoorSize[o] ?? "m") === size}
                    className="chip"
                    onClick={() => setOutdoorSize((s) => ({ ...s, [o]: size }))}
                  >
                    {outdoorSizes[o][size].label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {extras.includes("box") && (
            <div className="extra-detail">
              <span>Il box è compreso nel prezzo?</span>
              <div className="chips chips-sm" role="radiogroup" aria-label="Box compreso nel prezzo">
                <button type="button" role="radio" aria-checked={boxIncluded} className="chip" onClick={() => setBoxIncluded(true)}>
                  Sì, lo vendo con la casa
                </button>
                <button type="button" role="radio" aria-checked={!boxIncluded} className="chip" onClick={() => setBoxIncluded(false)}>
                  No, lo vendo a parte
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function AnalysisRow({ done, label, value }: { done: boolean; label: string; value: string }) {
  return (
    <li className={done ? "done" : undefined}>
      <span className="analysis-ico" aria-hidden="true">
        {done ? <Icon name="check" size={16} stroke={3} /> : <span className="spinner" />}
      </span>
      <span>
        <span className="analysis-label">{label}</span>
        <strong>{value}</strong>
      </span>
    </li>
  );
}

function Actions({ onBack, hideNext, nextLabel = "Continua" }: { onBack: () => void; hideNext?: boolean; nextLabel?: string }) {
  return (
    <div className="q-actions">
      <button type="button" className="icon-btn" onClick={onBack} aria-label="Indietro">
        <Icon name="back" />
      </button>
      {!hideNext && (
        <>
          <button type="submit" className="btn btn-blue">
            {nextLabel}
          </button>
          <span className="kbd-hint">
            oppure premi <kbd>Invio</kbd>
          </span>
        </>
      )}
    </div>
  );
}
