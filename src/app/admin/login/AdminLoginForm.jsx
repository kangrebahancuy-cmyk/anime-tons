"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiLock, FiUser, FiEye, FiEyeOff, FiShield, FiAlertCircle } from "react-icons/fi";
import { Button, Field, TextInput } from "../components/ui";

export default function AdminLoginForm({ isDevelopment }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login gagal.");
      router.push("/admin");
      router.refresh();
    } catch (loginError) { setError(loginError.message); } finally { setLoading(false); }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0e111a] px-4 py-10">
      <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-pink-600/10 blur-3xl" /><div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-violet-600/10 blur-3xl" />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-white"><FiArrowLeft /> Kembali ke website</Link>
        <div className="rounded-3xl border border-white/[0.09] bg-[#151924]/95 p-6 shadow-2xl shadow-black/30 sm:p-8">
          <div className="mb-8 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-violet-600 text-2xl font-black text-white shadow-lg shadow-pink-950/30">A</div><h1 className="mt-5 text-2xl font-bold tracking-tight text-white">Admin Console</h1><p className="mt-2 text-sm text-slate-500">Masuk untuk mengelola provider dan katalog anime.</p></div>
          <form onSubmit={submit} className="space-y-5">
            <Field label="Username" required><div className="relative"><FiUser className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" /><TextInput value={username} onChange={(e) => setUsername(e.target.value)} className="pl-10" placeholder="admin" autoComplete="username" required /></div></Field>
            <Field label="Password" required><div className="relative"><FiLock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" /><TextInput type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="px-10" placeholder="••••••••" autoComplete="current-password" required /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-white" aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}>{showPassword ? <FiEyeOff /> : <FiEye />}</button></div></Field>
            {error && <div className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-xs leading-relaxed text-red-200"><FiAlertCircle className="mt-0.5 shrink-0" />{error}</div>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? "Memeriksa credential..." : <><FiShield /> Masuk ke Dashboard</>}</Button>
          </form>
          {isDevelopment && <div className="mt-6 rounded-xl border border-amber-400/10 bg-amber-500/[0.05] p-3 text-center text-[11px] leading-relaxed text-amber-200/70">Mode lokal: gunakan <code className="text-amber-200">admin</code> / <code className="text-amber-200">admin123</code>. Ganti credential untuk production.</div>}
        </div>
        <p className="mt-5 text-center text-[11px] text-slate-600">Sesi admin tersimpan dengan HTTP-only cookie.</p>
      </div>
    </main>
  );
}
