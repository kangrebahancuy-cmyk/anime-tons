"use client";

import React, { useMemo, useState } from "react";
/* eslint-disable @next/next/no-img-element */
import { FiEdit2, FiPlus, FiTrash2, FiFilm, FiExternalLink, FiSearch, FiCheck, FiX } from "react-icons/fi";
import { Badge, Button, Card, EmptyState, Field, Modal, PageHeader, SearchBox, Select, TextArea, TextInput, Toggle } from "./ui";

const emptyForm = { title: "", slug: "", providerId: "", endpointId: "", providerSlug: "", poster: "", synopsis: "", status: "draft", featured: false };

function makeSlug(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

export default function ProfileManager({ profiles, providers, endpoints, settings, onSave, onDelete }) {
  const [query, setQuery] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const providerMap = useMemo(() => Object.fromEntries(providers.map((provider) => [provider.id, provider])), [providers]);
  const filtered = profiles.filter((profile) => {
    const matchesQuery = `${profile.title} ${profile.slug} ${profile.providerSlug}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (providerFilter === "all" || profile.providerId === providerFilter);
  });
  const availableEndpoints = endpoints.filter((endpoint) => endpoint.providerId === form.providerId);
  const detailEndpoints = availableEndpoints.filter((endpoint) => endpoint.capability === "detail" || endpoint.capability === "seriesDetail" || endpoint.capability === "filmDetail");

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, providerId: settings.activeProviderId || providers.find((provider) => provider.enabled && provider.baseUrl)?.id || providers[0]?.id || "" });
    setModalOpen(true);
  };
  const openEdit = (profile) => {
    setEditing(profile);
    setForm({ ...emptyForm, ...profile });
    setModalOpen(true);
  };
  const close = () => { if (!saving) setModalOpen(false); };
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const changeProvider = (providerId) => {
    const firstDetail = endpoints.find((endpoint) => endpoint.providerId === providerId && (endpoint.capability === "detail" || endpoint.capability === "seriesDetail" || endpoint.capability === "filmDetail"));
    setForm((current) => ({ ...current, providerId, endpointId: firstDetail?.id || "" }));
  };
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave("profiles", form, editing?.id);
      setEditing(null);
      setModalOpen(false);
    } catch { /* The dashboard displays the API error. */ } finally { setSaving(false); }
  };
  const togglePublish = async (profile) => {
    try { await onSave("profiles", { ...profile, status: profile.status === "published" ? "draft" : "published" }, profile.id); } catch { /* noop */ }
  };

  return (
    <>
      <PageHeader
        eyebrow="Katalog konten"
        title="Profil Anime"
        description="Hubungkan slug situs dengan slug atau ID dari provider. Setiap profil dapat memakai provider dan endpoint detail yang berbeda."
        action={<Button onClick={openCreate}><FiPlus /> Tambah Profil</Button>}
      />
      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBox value={query} onChange={setQuery} placeholder="Cari judul, slug, atau ID provider..." />
          <Select value={providerFilter} onChange={(e) => setProviderFilter(e.target.value)} className="sm:max-w-xs">
            <option value="all">Semua provider</option>
            {providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}
          </Select>
          <span className="text-xs text-slate-500 sm:ml-auto">{filtered.length} dari {profiles.length} profil</span>
        </div>
      </Card>
      {filtered.length === 0 ? (
        <Card><EmptyState icon={FiFilm} title={profiles.length ? "Profil tidak ditemukan" : "Belum ada profil anime"} description={profiles.length ? "Coba ubah kata pencarian atau filter provider." : "Tambahkan profil dan pilih provider serta endpoint detailnya."} action={!profiles.length && <Button onClick={openCreate}><FiPlus /> Tambah Profil</Button>} /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[minmax(220px,1.4fr)_1fr_1fr_100px_150px] gap-4 border-b border-white/[0.08] bg-white/[0.02] px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 lg:grid">
            <span>Anime</span><span>Provider</span><span>Slug provider</span><span>Status</span><span className="text-right">Aksi</span>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {filtered.map((profile) => {
              const provider = providerMap[profile.providerId];
              return (
                <div key={profile.id} className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(220px,1.4fr)_1fr_1fr_100px_150px] lg:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <img src={profile.poster || "https://placehold.co/80x120/252736/FFFFFF?text=Anime"} alt="" className="h-16 w-11 shrink-0 rounded-md bg-slate-800 object-cover" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold text-white">{profile.title}</h3>{profile.featured && <Badge tone="pink">Featured</Badge>}</div>
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-500">/detail/{profile.slug}</p>
                    </div>
                  </div>
                  <div><Badge tone="blue">{provider?.name || "Provider hilang"}</Badge></div>
                  <div className="min-w-0"><p className="truncate font-mono text-xs text-slate-400" title={profile.providerSlug}>{profile.providerSlug}</p></div>
                  <div><button onClick={() => togglePublish(profile)}><Badge tone={profile.status === "published" ? "green" : "amber"}>{profile.status === "published" ? "Published" : "Draft"}</Badge></button></div>
                  <div className="flex flex-wrap justify-start gap-1 lg:justify-end">
                    {profile.status === "published" && <a href={`/detail/${profile.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white" title="Lihat halaman"><FiExternalLink /></a>}
                    <button onClick={() => openEdit(profile)} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white" title="Edit profil"><FiEdit2 /></button>
                    <button onClick={() => onDelete("profiles", profile)} className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300" title="Hapus profil"><FiTrash2 /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-sky-400/10 bg-sky-500/[0.04] p-4 text-xs leading-relaxed text-slate-400">
        <FiSearch className="mt-0.5 shrink-0 text-sky-400" />
        <p><strong className="text-slate-300">Tips:</strong> gunakan menu API Tester untuk mencari judul dan menyalin slug/ID dari response sebelum membuat profil. Profil dengan status Draft tidak ditampilkan sebagai profil unggulan.</p>
      </div>

      <Modal open={modalOpen} onClose={close} title={editing ? "Edit profil anime" : "Tambah profil anime"} description="Profil menghubungkan URL publik /detail/:slug dengan data dari provider." wide>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Judul anime" required><TextInput value={form.title} onChange={(e) => { update("title", e.target.value); if (!editing) update("slug", makeSlug(e.target.value)); }} placeholder="Contoh: One Piece" required /></Field>
            <Field label="Slug halaman" required hint="/detail/:slug"><TextInput value={form.slug} onChange={(e) => update("slug", makeSlug(e.target.value))} placeholder="one-piece" required /></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Provider" required><Select value={form.providerId} onChange={(e) => changeProvider(e.target.value)} required><option value="">Pilih provider</option>{providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</Select></Field>
            <Field label="Slug / ID dari provider" required hint="contoh: one-piece-sub-indonesia"><TextInput value={form.providerSlug} onChange={(e) => update("providerSlug", e.target.value)} placeholder="one-piece-sub-indonesia" required /></Field>
          </div>
          <Field label="Endpoint detail" hint="opsional, tapi direkomendasikan">
            <Select value={form.endpointId} onChange={(e) => update("endpointId", e.target.value)}>
              <option value="">Gunakan endpoint detail provider</option>
              {detailEndpoints.map((endpoint) => <option key={endpoint.id} value={endpoint.id}>{endpoint.name} — {endpoint.path}</option>)}
              {availableEndpoints.filter((endpoint) => !detailEndpoints.includes(endpoint)).map((endpoint) => <option key={endpoint.id} value={endpoint.id}>{endpoint.name} — {endpoint.path}</option>)}
            </Select>
          </Field>
          <Field label="URL poster" hint="https"><TextInput type="url" value={form.poster} onChange={(e) => update("poster", e.target.value)} placeholder="https://cdn.contoh.com/poster.jpg" /></Field>
          <Field label="Sinopsis"><TextArea value={form.synopsis} onChange={(e) => update("synopsis", e.target.value)} placeholder="Sinopsis atau catatan internal profil..." /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Status publikasi"><Select value={form.status} onChange={(e) => update("status", e.target.value)}><option value="draft">Draft</option><option value="published">Published</option></Select></Field>
            <div className="flex items-end pb-1"><Toggle checked={form.featured} onChange={(value) => update("featured", value)} label="Tandai sebagai featured" description="Muncul di profil unggulan admin" /></div>
          </div>
          <div className="flex justify-end gap-3 border-t border-white/[0.08] pt-5">
            <Button type="button" variant="secondary" onClick={close}><FiX /> Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : <><FiCheck /> Simpan Profil</>}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
