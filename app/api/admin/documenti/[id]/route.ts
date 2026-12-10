import { NextResponse } from "next/server";
import { adminPhone } from "@/lib/admin";
import { adminDoc, adminDocUrl } from "@/lib/admin-db";

// Apre (anteprima) o scarica (?scarica=1) un documento: rimanda a un link firmato valido 5 minuti.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPhone())) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { id } = await params;
  const doc = await adminDoc(id);
  const url = doc ? await adminDocUrl(doc, new URL(req.url).searchParams.has("scarica")) : null;
  if (!url) return NextResponse.json({ error: "File non trovato." }, { status: 404 });
  return NextResponse.redirect(url, 302);
}
