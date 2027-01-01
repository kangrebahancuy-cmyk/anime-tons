"use client";

import React, { useCallback, useState } from "react";
import { FiGrid, FiServer, FiFilm, FiCode, FiPlusSquare, FiPlay, FiSettings, FiLogOut, FiMenu, FiX, FiExternalLink, FiActivity } from "react-icons/fi";
import Overview from "./Overview";
import ProviderManager from "./ProviderManager";
import ProfileManager from "./ProfileManager";
import EndpointManager from "./EndpointManager";
import ApiTester from "./ApiTester";
import SettingsPanel from "./SettingsPanel";
import { Badge, Toast } from "./ui";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: FiGrid },
  { id: "providers", label: "Provider API", icon: FiServer },
  { id: "profiles", label: "Profil Anime", icon: FiFilm },
  { id: "endpoints", label: "Katalog Endpoint", icon: FiCode },
  { id: "custom", label: "Custom Endpoint", icon: FiPlusSquare },
  { id: "tester", label: "API Tester", icon: FiPlay },
  { id: "settings", label: "Settings", icon: FiSettings },
];

const VIEW_LABELS = Object.fromEntries(NAV_ITEMS.map((item) => [item.id, item.label]));

export default function AdminDashboard({ initialState, username, isDevelopment }) {
  const [data, setData] = useState(initialState);
  const [view, setView] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [testerPreset, setTesterPreset] = useState(null);
  const [testerKey, setTesterKey] = useState(0);

  const notify = useCallback((message, type = "success") => setToast({ message, type, id: Date.now() }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin/state", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Gagal memuat ulang data admin.");
    setData(payload);
    return payload;
  }, []);

  const saveEntity = async (collection, values, id) => {
    try {
      const response = await fetch(id ? `/api/admin/${collection}/${id}` : `/api/admin/${collection}`, {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Data gagal disimpan.");
      await refresh();
      notify(`${collection === "providers" ? "Provider" : collection === "endpoints" ? "Endpoint" : "Profil"} berhasil ${id ? "diperbarui" : "ditambahkan"}.`);
      return payload.item;
    } catch (error) {
      notify(error.message, "error");
      throw error;
    }
  };

  const deleteEntity = async (collection, item) => {
    const label = item.name || item.title;
    if (!window.confirm(`Hapus ${label}? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      const response = await fetch(`/api/admin/${collection}/${item.id}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Data gagal dihapus.");
      await refresh();
      notify(`${label} berhasil dihapus.`);
    } catch (error) { notify(error.message, "error"); }
  };

  const saveSettings = async (values) => {
    try {
      const response = await fetch("/api/admin/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Pengaturan gagal disimpan.");
      await refresh();
      notify("Pengaturan berhasil disimpan dan provider situs diperbarui.");
      return payload.settings;
    } catch (error) { notify(error.message, "error"); throw error; }
  };

  const navigate = (nextView) => {
    setView(nextView);
    setMobileOpen(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openTester = (id) => {
    const endpoint = data.endpoints.find((item) => item.id === id);
    setTesterPreset(endpoint ? { endpointId: endpoint.id, providerId: endpoint.providerId } : { providerId: id });
    setTesterKey((key) => key + 1);
    navigate("tester");
  };
  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };

  const counts = {
    providers: data.providers.length,
    profiles: data.profiles.length,
    endpoints: data.endpoints.length,
    custom: data.endpoints.filter((endpoint) => endpoint.isCustom).length,
  };
  const activeProvider = data.providers.find((provider) => provider.id === data.settings.activeProviderId);

  return (
    <div className="min-h-screen bg-[#0e111a] text-slate-200">
      {mobileOpen && <button className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Tutup menu" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/[0.07] bg-[#121622] transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center justify-between border-b border-white/[0.07] px-5">
          <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 text-lg font-black text-white shadow-lg shadow-pink-950/30">A</div><div><p className="text-sm font-bold tracking-tight text-white">Anime Tons</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Admin Console</p></div></div>
          <button className="rounded-lg p-2 text-slate-500 hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMobileOpen(false)}><FiX /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600">Menu utama</p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const count = counts[item.id];
            return <button key={item.id} onClick={() => navigate(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${view === item.id ? "bg-pink-500/10 text-pink-300 shadow-inner" : "text-slate-400 hover:bg-white/[0.04] hover:text-white"}`}><Icon size={18} className={view === item.id ? "text-pink-400" : "text-slate-500"} /><span className="flex-1">{item.label}</span>{count !== undefined && <span className={`rounded-md px-2 py-0.5 text-[10px] ${view === item.id ? "bg-pink-500/15 text-pink-300" : "bg-white/[0.05] text-slate-500"}`}>{count}</span>}</button>;
          })}
        </nav>
        <div className="border-t border-white/[0.07] p-4">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"><FiExternalLink size={17} /> Lihat website</a>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-500 transition hover:bg-red-500/10 hover:text-red-300"><FiLogOut size={17} /> Logout admin</button>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0e111a]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3"><button className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Buka menu"><FiMenu size={21} /></button><div className="min-w-0"><div className="flex items-center gap-2 text-[11px] text-slate-600"><span>Admin</span><span>/</span><span className="truncate text-slate-400">{VIEW_LABELS[view]}</span></div><p className="mt-1 truncate text-sm font-semibold text-white">{data.settings.siteName || "Anime Tons"}</p></div></div>
          <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-[10px] uppercase tracking-wider text-slate-600">Provider aktif</p><p className="mt-1 text-xs font-semibold text-slate-300">{activeProvider?.name || "Belum dipilih"}</p></div>{activeProvider && <Badge tone="green"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />{activeProvider.status}</Badge>}<div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-violet-600 text-xs font-bold text-white">{username?.charAt(0).toUpperCase() || "A"}</div></div>
        </header>
        <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
          {view === "overview" && <Overview data={data} onNavigate={navigate} onSaveSettings={saveSettings} />}
          {view === "providers" && <ProviderManager providers={data.providers} endpoints={data.endpoints} profiles={data.profiles} settings={data.settings} onSave={saveEntity} onDelete={deleteEntity} onOpenTester={openTester} />}
          {view === "profiles" && <ProfileManager profiles={data.profiles} providers={data.providers} endpoints={data.endpoints} settings={data.settings} onSave={saveEntity} onDelete={deleteEntity} />}
          {view === "endpoints" && <EndpointManager endpoints={data.endpoints} providers={data.providers} onSave={saveEntity} onDelete={deleteEntity} onOpenTester={openTester} />}
          {view === "custom" && <EndpointManager endpoints={data.endpoints} providers={data.providers} customOnly onSave={saveEntity} onDelete={deleteEntity} onOpenTester={openTester} />}
          {view === "tester" && <ApiTester key={testerKey} endpoints={data.endpoints} providers={data.providers} preset={testerPreset} />}
          {view === "settings" && <SettingsPanel data={data} username={username} onSaveSettings={saveSettings} />}
        </main>
        <footer className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-6 pb-6 pt-2 text-[11px] text-slate-600 lg:px-8"><span className="flex items-center gap-2"><FiActivity /> Anime Tons Admin Console</span>{isDevelopment && <span>Local development mode</span>}<span>v1.0</span></footer>
      </div>
      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
