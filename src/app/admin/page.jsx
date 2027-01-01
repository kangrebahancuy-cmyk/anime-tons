import { redirect } from "next/navigation";
import AdminDashboard from "./components/AdminDashboard";
import { getAdminSession } from "@/lib/admin/auth";
import { readState } from "@/lib/admin/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Console — Anime Tons" };

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const state = await readState();
  return <AdminDashboard initialState={state} username={session.username} isDevelopment={process.env.NODE_ENV !== "production"} />;
}
