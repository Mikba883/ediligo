import { NextResponse } from "next/server";
import { getAccount, getProperty } from "@/lib/accounts";
import { DocRefusal, checkDocument, readIdentity } from "@/lib/ai-documents";
import { aiConfigured } from "@/lib/ai-report";
import {
  deleteDoc,
  docDownloadUrl,
  dropOlder,
  getDoc,
  ID_KINDS,
  isIdKind,
  listDocs,
  readDocFile,
  updateDoc,
  type DocCheck,
  type DocStatus,
} from "@/lib/documents";
import { sessionPhone } from "@/lib/session";

export const maxDuration = 120;

async function load(params: Promise<{ id: string; docId: string }>) {
  const phone = await sessionPhone();
  const account = phone ? await getAccount(phone) : null;
  if (!account) return { error: NextResponse.json({ error: "Accedi con il tuo cellulare." }, { status: 401 }) };
  const { id, docId } = await params;
  const doc = await getDoc(account.id, docId);
  if (!doc || doc.property_id !== id) return { error: NextResponse.json({ error: "Documento non trovato." }, { status: 404 }) };
  return { account, doc };
}

const statusOf: Record<DocCheck["esito"], DocStatus> = {
  in_regola: "ok",
  da_sistemare: "attenzione",
  non_leggibile: "illeggibile",
};

// Passo 2: il file è su Storage. Lo leggiamo con l'AI e salviamo dati ed esito.
// Le pratiche del Comune si leggono insieme alla planimetria, se c'è, per confrontarle.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string; docId: string }> }) {
  const r = await load(params);
  if ("error" in r) return r.error;
  const { account, doc } = r;
  const property = await getProperty(account.id, doc.property_id);
  if (!property) return NextResponse.json({ error: "Casa non trovata." }, { status: 404 });

  const file = await readDocFile(doc);
  if (!file) return NextResponse.json({ error: "Il file non è arrivato. Riprova a caricarlo." }, { status: 400 });
  await dropOlder(account.id, doc);

  if (!aiConfigured()) {
    await updateDoc(account.id, doc.id, { status: "caricato" });
    return NextResponse.json({ doc: { ...doc, status: "caricato", check: null } });
  }

  await updateDoc(account.id, doc.id, { status: "verifica" });
  try {
    // Documento d'identità di una delle parti: leggiamo solo i dati anagrafici.
    const kind: string = doc.kind; // getDoc legge anche i documenti d'identità
    if (isIdKind(kind)) {
      const who = ID_KINDS.find((k) => k.id === kind)!.name;
      const id = await readIdentity({ file, mime: doc.mime }, who);
      const status: DocStatus = !id.leggibile ? "illeggibile" : id.documento_identita && !id.problemi.length ? "ok" : "attenzione";
      await updateDoc(account.id, doc.id, { status, check: id, error: null });
      return NextResponse.json({ doc: { ...doc, status, check: id } });
    }
    let planimetria = null;
    if (doc.kind === "pratiche") {
      const plan = (await listDocs(account.id, doc.property_id)).find((d) => d.kind === "planimetria");
      const planFile = plan ? await readDocFile(plan) : null;
      if (plan && planFile) planimetria = { file: planFile, mime: plan.mime };
    }
    const check = await checkDocument(doc.kind, { file, mime: doc.mime }, property, account.name, planimetria);
    const status = statusOf[check.esito];
    await updateDoc(account.id, doc.id, { status, check, error: null });
    return NextResponse.json({ doc: { ...doc, status, check } });
  } catch (e) {
    console.error("documenti/verifica", e);
    const error = `${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`.slice(0, 2000);
    await updateDoc(account.id, doc.id, { status: "errore", error });
    const msg =
      e instanceof DocRefusal
        ? "Non siamo riusciti a controllare questo file."
        : "Il file è salvato, ma la verifica non è riuscita. Riprova tra poco.";
    return NextResponse.json({ error: msg, doc: { ...doc, status: "errore", check: null } }, { status: 502 });
  }
}

// Scarica il proprio file: rimanda a un link firmato che vale 5 minuti.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; docId: string }> }) {
  const r = await load(params);
  if ("error" in r) return r.error;
  const url = await docDownloadUrl(r.doc);
  return url ? NextResponse.redirect(url) : NextResponse.json({ error: "File non disponibile." }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; docId: string }> }) {
  const r = await load(params);
  if ("error" in r) return r.error;
  return (await deleteDoc(r.account.id, r.doc))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Non riusciamo a cancellare il file. Riprova tra poco." }, { status: 502 });
}
