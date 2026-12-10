import { redirect } from "next/navigation";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { adminPhone } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminAccesso() {
  if (await adminPhone()) redirect("/admin/lead");
  return <AdminLogin />;
}
