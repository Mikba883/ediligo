import { NextResponse } from "next/server";
import { getAccount } from "@/lib/accounts";
import { createReportToken } from "@/lib/report-token";
import { sessionPhone } from "@/lib/session";

// Chi è collegato. Il permesso per il report si rinnova a ogni visita.
export async function GET() {
  const phone = await sessionPhone();
  if (!phone) return NextResponse.json({ account: null });
  const account = await getAccount(phone);
  if (!account) return NextResponse.json({ account: null });
  return NextResponse.json({
    account: { name: account.name, phone: `${phone.slice(0, 6)}••••${phone.slice(-2)}` },
    reportToken: createReportToken(phone),
  });
}
