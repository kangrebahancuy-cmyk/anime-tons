"use client";

import React, { useEffect, useState } from "react";
import { FiServer, FiFilm, FiCode, FiPlus, FiPlay, FiArrowRight, FiCheck, FiActivity, FiGlobe, FiDatabase, FiExternalLink } from "react-icons/fi";
import { Badge, Button, Card, PageHeader, Select } from "./ui";

function Stat({ icon: Icon, label, value, tone = "pink" }) {
  const tones = { pink: "bg-pink-500/10 text-pink-400", blue: "bg-sky-500/10 text-sky-400", violet: "bg-violet-500/10 text-violet-400", emerald: "bg-emerald-500/10 text-emerald-400" };
  return <Card className="p-5"><div className="flex items-center justify-between"><div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p></div><div className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={22} /></div></div></Card>;
}

export default function Overview({ data, onNavigate, onSaveSettings }) {
  const { providers, profiles, endpoints, settings, activity } = data;
  const [activeProviderId, setActiveProviderId] = useState(settings.activeProviderId || "");
  const [saving, setSaving] = useState(false);
  useEffect(() => setActiveProviderId(settings.activeProviderId || ""), [settings.activeProviderId]);
  const provider = providers.find((item) => item.id === settings.activeProviderId);
  const profile = profiles.find((item) => item.id === settings.activeProfileId);
  const saveProvider = async () => {
    setSaving(true);
    try { await onSaveSettings({ activeProviderId }); } catch { /* dashboard shows the error */ } finally { setSaving(false); }
  };
  const published = profiles.filter((item) => item.status === "published").length;
  const custom = endpoints.filter((item) => item.isCustom).length;

  return (
    <>
      <PageHeader eyebrow="Ringkasan" title="Selamat datang di Admin Console" description="Pantau provider, kelola profil anime, dan pastikan setiap endpoint siap digunakan." action={<Button onClick={() => onNavigate("profiles")}><FiPlus /> Buat Profil Anime</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={FiServer} label="Total provider" value={providers.length} tone="blue" />
        <Stat icon={FiFilm} label="Profil published" value={`${published}/${profiles.length}`} tone="pink" />
        <Stat icon={FiCode} label="Katalog endpoint" value={endpoints.length} tone="violet" />
        <Stat icon={FiPlus} label="Custom endpoint" value={custom} tone="emerald" />
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4"><div><h2 className="text-sm font-bold text-white">Provider situs aktif</h2><p className="mt-1 text-xs text-slate-500">Digunakan oleh beranda, pencarian, detail, dan player.</p></div><Badge tone="green"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Online</Badge></div>
          <div className="p-5">
            {provider ? <div className="flex flex-col gap-5 sm:flex-row sm:items-center"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pink-500/10 text-pink-400"><FiGlobe size={23} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold text-white">{provider.name}</h3><Badge tone={provider.status === "active" ? "green" : "amber"}>{provider.status}</Badge></div><p className="mt-2 break-all font-mono text-xs text-slate-500">{provider.baseUrl || "Base URL belum diisi"}</p></div><a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white"><FiExternalLink /> Lihat situs</a></div> : <p className="text-sm text-amber-300">Belum ada provider aktif. Pilih provider di bawah.</p>}
            <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]"><Select value={activeProviderId} onChange={(e) => setActiveProviderId(e.target.value)}><option value="">Pilih provider situs</option>{providers.filter((item) => item.enabled && item.baseUrl).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><Button onClick={saveProvider} disabled={saving || !activeProviderId}>{saving ? "Menyimpan..." : <><FiCheck /> Terapkan</>}</Button></div>
            <div className="mt-5 grid gap-3 border-t border-white/[0.07] pt-5 sm:grid-cols-2"><div className="rounded-xl bg-white/[0.025] p-4"><p className="text-[11px] uppercase tracking-wider text-slate-500">Profil unggulan</p><p className="mt-2 truncate text-sm font-semibold text-slate-200">{profile?.title || "Belum dipilih"}</p></div><div className="rounded-xl bg-white/[0.025] p-4"><p className="text-[11px] uppercase tracking-wider text-slate-500">Endpoint tersedia</p><p className="mt-2 text-sm font-semibold text-slate-200">{endpoints.filter((item) => item.providerId === provider?.id && item.enabled).length} endpoint</p></div></div>
          </div>
        </Card>
        <Card className="p-5"><div className="mb-5 flex items-center gap-2"><FiActivity className="text-pink-400" /><h2 className="text-sm font-bold text-white">Aktivitas terbaru</h2></div><div className="space-y-4">{activity.slice(0, 5).map((item) => <div key={item.id} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-pink-500/70" /><div className="min-w-0"><p className="line-clamp-2 text-xs leading-relaxed text-slate-300">{item.message}</p><p className="mt-1 text-[10px] text-slate-600">{new Date(item.createdAt).toLocaleString("id-ID")}</p></div></div>)}{!activity.length && <p className="text-xs text-slate-500">Belum ada aktivitas.</p>}</div><button onClick={() => onNavigate("settings")} className="mt-5 flex items-center gap-2 text-xs font-semibold text-pink-400 hover:text-pink-300">Buka pengaturan <FiArrowRight /></button></Card>
      </div>
      <div className="mt-6"><h2 className="mb-4 text-sm font-bold text-white">Aksi cepat</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[
        { label: "Kelola provider", description: "Base URL & status", icon: FiServer, view: "providers" },
        { label: "Tambah profil", description: "Hubungkan provider", icon: FiFilm, view: "profiles" },
        { label: "Jelajahi endpoint", description: `${endpoints.length} endpoint terdaftar`, icon: FiCode, view: "endpoints" },
        { label: "Uji API", description: "Inspeksi response", icon: FiPlay, view: "tester" },
      ].map((item) => <button key={item.view} onClick={() => onNavigate(item.view)} className="group rounded-2xl border border-white/[0.08] bg-[#151824] p-5 text-left transition hover:-translate-y-0.5 hover:border-pink-500/30 hover:bg-[#191c2a]"><div className="flex items-center justify-between"><item.icon className="text-slate-400 group-hover:text-pink-400" size={20} /><FiArrowRight className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-pink-400" /></div><h3 className="mt-4 text-sm font-semibold text-white">{item.label}</h3><p className="mt-1 text-xs text-slate-500">{item.description}</p></button>)}</div></div>
      <div className="mt-6 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-xs text-slate-500"><FiDatabase className="text-emerald-400" /><span>Konfigurasi disimpan secara persisten di server. Perubahan provider langsung digunakan oleh halaman publik.</span></div>
    </>
  );
}
