import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "./auth";

export async function adminGuard() {
  if (await isAdminAuthenticated()) return null;
  return NextResponse.json({ error: "Sesi admin tidak valid atau sudah berakhir. Silakan login kembali." }, { status: 401 });
}

export function apiError(error, fallback = "Terjadi kesalahan pada server.") {
  const message = error?.message || fallback;
  const status = error?.status || (/tidak ditemukan|tidak valid|wajib|diisi|duplikat|sudah digunakan|tidak dapat dihapus/i.test(message) ? 400 : 500);
  if (status === 500) console.error("ADMIN_API_ERROR", error);
  return NextResponse.json({ error: message }, { status });
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    const error = new Error("Body permintaan harus berupa JSON yang valid.");
    error.status = 400;
    throw error;
  }
}
