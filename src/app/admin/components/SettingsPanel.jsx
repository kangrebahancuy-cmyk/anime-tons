"use client";

import React, { useEffect, useState } from "react";
import { FiCheck, FiDatabase, FiGlobe, FiSave, FiShield, FiUser } from "react-icons/fi";
import { Badge, Button, Card, Field, PageHeader, Select, TextInput } from "./ui";

export default function SettingsPanel({ data, username, onSaveSettings }) {
  const [form, setForm] = useState({ ...data.settings });
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm({ ...data.settings }), [data.settings]);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); setSaving(true);
    try { await onSaveSettings(form); } catch { /* dashboard shows the error */ } finally { setSaving(false); }
  };
  return (
    <>
      <PageHeader eyebrow="Konfigurasi aplikasi" title="Settings" description="Atur identitas situs, provider utama, dan profil yang digunakan sebagai profil unggulan." />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-6">
          <form onSubmit={submit} className="space-y-6">
            <div><h2 className="text-sm font-bold text-white">General</h2><p className="mt-1 text-xs text-slate-500">Informasi dasar aplikasi anime.</p></div>
            <Field label="Nama situs" required><TextInput value={form.siteName || ""} onChange={(e) => update("siteName", e.target.value)} required /></Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Provider utama situs" required><Select value={form.activeProviderId || ""} onChange={(e) => update("activeProviderId", e.target.value)} required><option value="">Pilih provider</option>{data.providers.filter((provider) => provider.enabled && provider.baseUrl).map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</Select></Field>
              <Field label="Profil unggulan"><Select value={form.activeProfileId || ""} onChange={(e) => update("activeProfileId", e.target.value)}><option value="">Tidak ada</option>{data.profiles.filter((profile) => profile.status === "published").map((profile) => <option key={profile.id} value={profile.id}>{profile.title}</option>)}</Select></Field>
            </div>
            <Field label="Items per page" hint="4–50"><TextInput type="number" min="4" max="50" value={form.itemsPerPage || 12} onChange={(e) => update("itemsPerPage", e.target.value)} /></Field>
            <div className="rounded-xl border border-sky-400/10 bg-sky-500/[0.04] p-4 text-xs leading-relaxed text-slate-400"><FiGlobe className="mb-2 text-sky-400" size={18} /><p>Provider utama menentukan endpoint home, ongoing, completed, search, list, dan episode pada halaman publik. Profil yang sudah memiliki provider sendiri tetap memakai provider tersebut saat detail dibuka.</p></div>
            <div className="flex justify-end border-t border-white/[0.08] pt-5"><Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : <><FiSave /> Simpan Pengaturan</>}</Button></div>
          </form>
        </Card>
        <div className="space-y-5">
          <Card className="p-5"><div className="flex items-center gap-2"><FiUser className="text-pink-400" /><h2 className="text-sm font-bold text-white">Sesi administrator</h2></div><div className="mt-4 flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-500/10 font-bold text-pink-300">{username?.charAt(0).toUpperCase() || "A"}</div><div><p className="text-sm font-semibold text-white">{username || "Admin"}</p><p className="mt-1 text-xs text-slate-500">Full access</p></div></div><Badge tone="green" className="mt-4">Authenticated</Badge></Card>
          <Card className="p-5"><div className="flex items-center gap-2"><FiDatabase className="text-emerald-400" /><h2 className="text-sm font-bold text-white">Penyimpanan</h2></div><p className="mt-3 text-xs leading-relaxed text-slate-500">Provider, profil, endpoint, pengaturan, dan log aktivitas disimpan di file konfigurasi server. Gunakan volume persisten saat deployment.</p><div className="mt-4 flex items-center gap-2 text-xs text-emerald-300"><FiCheck /> Persisten</div></Card>
          <Card className="p-5"><div className="flex items-center gap-2"><FiShield className="text-sky-400" /><h2 className="text-sm font-bold text-white">Keamanan</h2></div><p className="mt-3 text-xs leading-relaxed text-slate-500">API admin dilindungi sesi HTTP-only cookie. Ganti credential bawaan pada environment production.</p></Card>
        </div>
      </div>
    </>
  );
}
