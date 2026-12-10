import { redirect } from "next/navigation";
import { adminPhone } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  redirect((await adminPhone()) ? "/admin/lead" : "/admin/accesso");
}
