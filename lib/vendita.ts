import { randomInt } from "node:crypto";
import { codiceTaken, patchHouse, type Property } from "@/lib/accounts";
import { isPremium, missingRequired, REQUIRED } from "@/lib/area";
import { listDocs, type HouseDoc } from "@/lib/documents";
import { mappaVersion } from "@/lib/mappa-casa";

// L'app del venditore: i 5 passi della vendita e i dati nuovi della casa, salvati in properties.house.

export type StepId = "sopralluogo" | "documenti" | "annuncio" | "proposta" | "notaio";

export const STEPS: { id: StepId; n: number; title: string; short: string; icon: string; text: string; img: string }[] = [
  { id: "sopralluogo", n: 1, title: "Sopralluogo", short: "Sopralluogo", icon: "helmet", text: "Un architetto viene a casa e la verifica.", img: "/immagini/team/team-05-ingegneri-sopralluogo.jpg" },
  { id: "documenti", n: 2, title: "Verifica documentale", short: "Documenti", icon: "doc", text: "Carichi i documenti, li controlliamo.", img: "/immagini/team/team-04-progetto-architetto.jpg" },
  { id: "annuncio", n: 3, title: "Annuncio", short: "Annuncio", icon: "megaphone", text: "L'AI scrive l'annuncio, tu lo pubblichi.", img: "/immagini/annunci/annunci-03-soggiorno-luminoso.jpg" },
  { id: "proposta", n: 4, title: "Proposta d'acquisto", short: "Proposta", icon: "key", text: "Prepari la proposta quando arriva un'offerta.", img: "/immagini/team/team-06-firma-contratto.jpg" },
  { id: "notaio", n: 5, title: "Documenti al notaio", short: "Notaio", icon: "sign", text: "Tutto in ordine, pronto per il rogito.", img: "/immagini/team/team-08-notaio-firma.jpg" },
];
export const isStep = (s: string): s is StepId => STEPS.some((x) => x.id === s);

// Architetto o studio incaricato: lo assegna l'admin.
export type Architetto = { nome: string; studio?: string | null; telefono?: string | null; email?: string | null; assegnato_at?: string };

// Annuncio scritto dall'AI, con quello che il venditore ci ha detto.
export type AnnuncioInput = {
  prezzo: number | null;
  mq: number | null;
  locali: number | null;
  bagni: number | null;
  piano: string | null;
  spese: number | null;
  plus: string[];
  note: string;
};
export type Annuncio = AnnuncioInput & { titolo: string; testo: string; generato_at: string; versioni: number };

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function architettoOf(p: Property): Architetto | null {
  const a = p.house?.architetto as Architetto | undefined;
  return a && str(a.nome) ? a : null;
}
export const annuncioOf = (p: Property) => {
  const a = p.house?.annuncio as Annuncio | undefined;
  return a && str(a.testo) ? { ...a, testo: senzaVerifica(a.testo) } : null;
};
// I primi annunci dicevano sempre "documenti già verificati da un tecnico", anche quando non era vero: quella frase si toglie.
// Lo stato vero dei documenti è il semaforo, nella pagina della casa.
export const senzaVerifica = (testo: string) =>
  testo
    .split("\n")
    .map((riga) =>
      riga
        .split(/(?<=[.!?])\s+/)
        .filter((f) => !(/document|planimetri|conformit/i.test(f) && /verificat|controllat|certificat[ie]\b/i.test(f)))
        .join(" "),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
export const codiceOf = (p: Property) => str(p.house?.codice);
// Il numero da mettere nell'annuncio (segretaria AI): per ora lo assegna l'admin.
export const telefonoOf = (p: Property) => str(p.house?.telefono_annuncio);
export const comuneOf = (p: Property) => str(p.house?.city) ?? (p.address?.split(",").pop()?.trim() || null);

// Codice dell'immobile, tipo targa: ED-4K7P. Niente lettere che si confondono (0/O, 1/I/L).
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const makeCode = () => `ED-${Array.from({ length: 4 }, () => ALPHA[randomInt(ALPHA.length)]).join("")}`;

export async function ensureCodice(accountId: string, p: Property): Promise<string | null> {
  const have = codiceOf(p);
  if (have) return have;
  for (let i = 0; i < 5; i++) {
    const code = makeCode();
    if (await codiceTaken(code)) continue;
    const saved = await patchHouse(accountId, p.id, { codice: code });
    return saved ? code : null;
  }
  return null;
}

// A che punto è la casa: per ogni passo, fatto o no, e una riga di stato.
export type StepState = { id: StepId; done: boolean; status: string };
export function stepStates(p: Property, docs: { present: number; total: number }, proposalReady: boolean): StepState[] {
  const premium = isPremium(p);
  const arch = architettoOf(p);
  return [
    {
      id: "sopralluogo",
      done: premium && Boolean(arch),
      status: !premium ? "Da prenotare" : arch ? `Assegnato a ${arch.nome}` : "Stiamo assegnando l'architetto",
    },
    {
      id: "documenti",
      done: premium && docs.present >= docs.total,
      status: !premium ? "Con il Supporto Completo" : `${docs.present} di ${docs.total} obbligatori`,
    },
    { id: "annuncio", done: Boolean(annuncioOf(p)), status: annuncioOf(p) ? "Pronto da pubblicare" : premium ? "Da creare" : "Con il Supporto Completo" },
    { id: "proposta", done: false, status: proposalReady ? "Pronta quando arriva un'offerta" : "Dopo i documenti" },
    { id: "notaio", done: false, status: "In arrivo" },
  ];
}
export const currentStep = (s: StepState[]) => s.find((x) => !x.done) ?? s[s.length - 1];

// Stato completo di una casa, per la scheda e la schermata dei 5 passi.
export async function houseState(accountId: string, p: Property): Promise<{ docs: HouseDoc[]; states: StepState[]; current: StepState }> {
  const premium = isPremium(p);
  const docs = premium ? await listDocs(accountId, p.id) : [];
  const missing = missingRequired(docs);
  const states = stepStates(p, { present: REQUIRED.length - missing.length, total: REQUIRED.length }, premium && missing.length === 0);
  return { docs, states, current: currentStep(states) };
}

// Foto della prenotazione: diversa da quella del passo 1, così le due pagine non si confondono.
export const OFFERTA_IMG = "/immagini/team/team-02-architetta-cantiere.jpg";

// Foto della casa: quella caricata dal venditore. Senza, si vede la mappa della zona (mai la foto di un'altra casa).
export const mappaCasa = (p: Property, mini = false) => `/api/casa/${p.id}/mappa?v=${encodeURIComponent(mappaVersion(p))}${mini ? "&mini" : ""}`;
export function fotoCasa(p: Property): string | null {
  const v = str(p.house?.foto);
  return v ? `/api/casa/${p.id}/foto?v=${encodeURIComponent(v)}` : null;
}
