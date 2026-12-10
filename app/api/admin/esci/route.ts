import { NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/admin";

export async function POST() {
  const out = NextResponse.json({ ok: true });
  out.cookies.set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  return out;
}
