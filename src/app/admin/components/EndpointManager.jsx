"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FiCode, FiEdit2, FiPlus, FiTrash2, FiPlay, FiCheck, FiX, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { Badge, Button, Card, EmptyState, Field, Modal, PageHeader, SearchBox, Select, TextArea, TextInput, Toggle } from "./ui";

const emptyForm = { name: "", providerId: "", path: "", method: "GET", capability: "other", params: "", example: "", description: "", enabled: true, isCustom: true };
const PAGE_SIZE = 12;

export default function EndpointManager({ endpoints, providers, customOnly = false, onSave, onDelete, onOpenTester }) {
  const [query, setQuery] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");
  const [capabilityFilter, setCapabilityFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const providerMap = useMemo(() => Object.fromEntries(providers.map((provider) => [provider.id, provider])), [providers]);
  const capabilities = useMemo(() => [...new Set(endpoints.map((endpoint) => endpoint.capability).filter(Boolean))].sort(), [endpoints]);
  const filtered = endpoints.filter((endpoint) => {
    const matchesQuery = `${endpoint.name} ${endpoint.path} ${endpoint.example} ${endpoint.params}`.toLowerCase().includes(query.toLowerCase());
    const matchesProvider = providerFilter === "all" || endpoint.providerId === providerFilter;
    const matchesCapability = capabilityFilter === "all" || endpoint.capability === capabilityFilter;
    const matchesCustom = !customOnly || endpoint.isCustom;
    return matchesQuery && matchesProvider && matchesCapability && matchesCustom;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => { setPage(1); }, [customOnly, providerFilter, capabilityFilter, query]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetPage = () => setPage(1);
  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, providerId: providers.find((provider) => provider.enabled && provider.baseUrl)?.id || providers[0]?.id || "" });
    setModalOpen(true);
  };
  const openEdit = (endpoint) => {
    setEditing(endpoint);
    setForm({ ...emptyForm, ...endpoint });
    setModalOpen(true);
  };
  const close = () => { if (!saving) setModalOpen(false); };
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave("endpoints", form, editing?.id);
      setEditing(null);
      setModalOpen(false);
    } catch { /* The dashboard displays the API error. */ } finally { setSaving(false); }
  };
  const toggle = async (endpoint) => {
    try { await onSave("endpoints", { ...endpoint, enabled: !endpoint.enabled }, endpoint.id); } catch { /* noop */ }
  };

  return (
    <>
      <PageHeader
        eyebrow={customOnly ? "Endpoint fleksibel" : "Dokumentasi API"}
        title={customOnly ? "Custom Endpoint" : "Katalog Endpoint"}
        description={customOnly ? "Tambahkan endpoint yang belum ada di katalog bawaan. Endpoint custom langsung bisa diuji dan dipakai oleh profil." : "Semua endpoint dari dokumentasi provider dikumpulkan di satu tempat, lengkap dengan path, parameter, dan contoh URL."}
        action={<Button onClick={openCreate}><FiPlus /> {customOnly ? "Tambah Custom Endpoint" : "Tambah Endpoint"}</Button>}
      />
      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBox value={query} onChange={(value) => { setQuery(value); resetPage(); }} placeholder="Cari nama, path, atau parameter..." />
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Select value={providerFilter} onChange={(e) => { setProviderFilter(e.target.value); resetPage(); }}><option value="all">Semua provider</option>{providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</Select>
            <Select value={capabilityFilter} onChange={(e) => { setCapabilityFilter(e.target.value); resetPage(); }}><option value="all">Semua kategori</option>{capabilities.map((capability) => <option key={capability} value={capability}>{capability}</option>)}</Select>
          </div>
          <span className="whitespace-nowrap text-xs text-slate-500 lg:ml-auto">{filtered.length} endpoint</span>
        </div>
      </Card>
      {visible.length === 0 ? (
        <Card><EmptyState icon={FiCode} title={endpoints.length ? "Endpoint tidak ditemukan" : customOnly ? "Belum ada custom endpoint" : "Belum ada endpoint"} description={customOnly ? "Buat endpoint pertama untuk API yang belum tersedia di katalog." : "Ubah filter atau tambahkan endpoint baru."} action={<Button onClick={openCreate}><FiPlus /> Tambah Endpoint</Button>} /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-white/[0.06]">
            {visible.map((endpoint) => {
              const provider = providerMap[endpoint.providerId];
              return (
                <div key={endpoint.id} className="p-5 transition hover:bg-white/[0.015]">
                  <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">{endpoint.name}</h3>
                        {endpoint.isCustom && <Badge tone="violet">Custom</Badge>}
                        <Badge tone={endpoint.enabled ? "green" : "slate"}>{endpoint.enabled ? "Enabled" : "Disabled"}</Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge tone="blue">{provider?.name || "Provider hilang"}</Badge>
                        <span className="rounded-md bg-emerald-500/10 px-2 py-1 font-mono text-[11px] font-bold text-emerald-300">{endpoint.method}</span>
                        <code className="break-all rounded-md bg-black/20 px-2 py-1 font-mono text-[11px] text-slate-300">{endpoint.path}</code>
                      </div>
                      <div className="mt-3 grid gap-2 text-xs text-slate-500 md:grid-cols-2">
                        {endpoint.params && <p><span className="font-semibold text-slate-400">Parameter:</span> <span className="font-mono">{endpoint.params}</span></p>}
                        {endpoint.example && <p className="md:col-span-2"><span className="font-semibold text-slate-400">Contoh:</span> <a href={`${provider?.baseUrl || ""}${endpoint.example}`} target="_blank" rel="noreferrer" className="break-all font-mono text-sky-400 hover:underline">{endpoint.example}</a></p>}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1">
                      <button onClick={() => toggle(endpoint)} className="rounded-lg px-2.5 py-2 text-xs text-slate-500 transition hover:bg-white/10 hover:text-white" title={endpoint.enabled ? "Nonaktifkan endpoint" : "Aktifkan endpoint"}>{endpoint.enabled ? "Nonaktif" : "Aktif"}</button>
                      <Button size="sm" variant="ghost" onClick={() => onOpenTester(endpoint.id)} disabled={!provider?.baseUrl}><FiPlay /> Uji</Button>
                      <button onClick={() => openEdit(endpoint)} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white" title="Edit endpoint"><FiEdit2 /></button>
                      <button onClick={() => onDelete("endpoints", endpoint)} className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300" title="Hapus endpoint"><FiTrash2 /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {pageCount > 1 && (
            <div className="flex items-center justify-between border-t border-white/[0.08] px-5 py-3">
              <span className="text-xs text-slate-500">Halaman {page} dari {pageCount}</span>
              <div className="flex gap-2"><Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><FiChevronLeft /> Sebelumnya</Button><Button size="sm" variant="secondary" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Berikutnya <FiChevronRight /></Button></div>
            </div>
          )}
        </Card>
      )}

      <Modal open={modalOpen} onClose={close} title={editing ? "Edit endpoint" : customOnly ? "Tambah custom endpoint" : "Tambah endpoint"} description="Path dibaca dari base URL provider. Gunakan :nama untuk parameter path, misalnya /anime/detail/:slug." wide>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nama endpoint" required><TextInput value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Contoh: Detail Anime" required /></Field>
            <Field label="Provider" required><Select value={form.providerId} onChange={(e) => update("providerId", e.target.value)} required><option value="">Pilih provider</option>{providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</Select></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-[1fr_150px]">
            <Field label="Path endpoint" required hint="diawali /"><TextInput value={form.path} onChange={(e) => update("path", e.target.value)} placeholder="/anime/detail/:slug" className="font-mono" required /></Field>
            <Field label="Method"><Select value={form.method} onChange={(e) => update("method", e.target.value)}>{["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => <option key={method}>{method}</option>)}</Select></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Kategori / capability"><Select value={form.capability} onChange={(e) => update("capability", e.target.value)}><option value="other">Lainnya</option>{[...new Set([...capabilities, "home", "ongoing", "completed", "latest", "popular", "search", "detail", "episode", "list", "genre", "genres", "schedule", "batch", "server", "seasons", "season", "type"])].map((capability) => <option key={capability} value={capability}>{capability}</option>)}</Select></Field>
            <Field label="Parameter" hint="opsional"><TextInput value={form.params} onChange={(e) => update("params", e.target.value)} placeholder="slug, page=1" /></Field>
          </div>
          <Field label="Contoh URL / path" hint="opsional"><TextInput value={form.example} onChange={(e) => update("example", e.target.value)} placeholder="/anime/detail/one-piece?page=1" className="font-mono" /></Field>
          <Field label="Deskripsi"><TextArea value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Jelaskan kegunaan endpoint ini..." /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Toggle checked={form.enabled} onChange={(value) => update("enabled", value)} label="Endpoint enabled" description="Dapat digunakan pada API tester" />
            <Toggle checked={form.isCustom} onChange={(value) => update("isCustom", value)} label="Tandai sebagai custom" description="Muncul di menu Custom Endpoint" />
          </div>
          <div className="flex justify-end gap-3 border-t border-white/[0.08] pt-5">
            <Button type="button" variant="secondary" onClick={close}><FiX /> Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : <><FiCheck /> Simpan Endpoint</>}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
