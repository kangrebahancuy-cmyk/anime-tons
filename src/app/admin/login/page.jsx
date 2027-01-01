import { redirect } from "next/navigation";
import AdminLoginForm from "./AdminLoginForm";
import { getAdminSession } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Login Admin — Anime Tons" };

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin");
  return <AdminLoginForm isDevelopment={process.env.NODE_ENV !== "production"} />;
}
