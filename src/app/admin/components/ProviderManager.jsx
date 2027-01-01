"use client";

import React, { useState } from "react";
import { FiEdit2, FiPlus, FiServer, FiTrash2, FiPlay, FiGlobe, FiCheck, FiX } from "react-icons/fi";
import { Badge, Button, Card, EmptyState, Field, Modal, PageHeader, Select, TextInput, TextArea, Toggle } from "./ui";

const emptyForm = { name: "", slug: "", baseUrl: "", description: "", status: "active", enabled: true };

function statusTone(status) {
  if (status === "active") return "green";
  if (status === "needs_config") return "amber";
  return "slate";
}

export default function ProviderManager({ providers, endpoints, profiles, settings, onSave, onDelete, onOpenTester }) {
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setModalOpen(true);
  };
  const openEdit = (provider) => {
    setEditing(provider);
    setForm({ ...emptyForm, ...provider });
    setModalOpen(true);
  };
  const close = () => { if (!saving) setModalOpen(false); };
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave("providers", form, editing?.id);
      setEditing(null);
      setModalOpen(false);
    } catch { /* The dashboard displays the API error. */ } finally { setSaving(false); }
  };
  const toggle = async (provider) => {
    try { await onSave("providers", { ...provider, enabled: !provider.enabled }, provider.id); } catch { /* noop */ }
  };

  return (
    <>
      <PageHeader
        eyebrow="Konfigurasi sumber data"
        title="Provider API"
        description="Kelola base URL dan status setiap sumber. Provider yang aktif dapat dipilih sebagai sumber utama situs dari menu Settings."
        action={<Button onClick={openCreate}><FiPlus /> Tambah Provider</Button>}
      />
      {providers.length === 0 ? (
        <Card><EmptyState icon={FiServer} title="Belum ada provider" description="Tambahkan provider pertama untuk mulai mengatur endpoint dan profil anime." action={<Button onClick={openCreate}><FiPlus /> Tambah Provider</Button>} /></Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {providers.map((provider) => {
            const endpointCount = endpoints.filter((endpoint) => endpoint.providerId === provider.id).length;
            const profileCount = profiles.filter((profile) => profile.providerId === provider.id).length;
            const isSiteProvider = settings.activeProviderId === provider.id;
            return (
              <Card key={provider.id} className="overflow-hidden">
                <div className="flex items-start justify-between gap-4 p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pink-500/10 text-pink-400"><FiServer size={21} /></div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-bold text-white">{provider.name}</h2>
                        {isSiteProvider && <Badge tone="pink">Provider situs</Badge>}
                        {provider.status === "needs_config" && <Badge tone="amber">Perlu konfigurasi</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">/{provider.slug}</p>
                    </div>
                  </div>
                  <Toggle checked={provider.enabled} onChange={() => toggle(provider)} label="" description="" />
                </div>
                <div className="border-t border-white/[0.06] px-5 py-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400"><FiGlobe className="shrink-0" /><span className="break-all">{provider.baseUrl || "Base URL belum diisi"}</span></div>
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500">{provider.description || "Tidak ada deskripsi."}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="blue">{endpointCount} endpoint</Badge>
                    <Badge tone="violet">{profileCount} profil</Badge>
                    <Badge tone={statusTone(provider.status)}>{provider.enabled ? "Enabled" : "Disabled"}</Badge>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.06] bg-black/10 px-5 py-3">
                  <Button size="sm" variant="ghost" onClick={() => onOpenTester(provider.id)} disabled={!provider.baseUrl} title={!provider.baseUrl ? "Isi base URL terlebih dahulu" : "Uji endpoint provider"}><FiPlay /> Uji API</Button>
                  <Button size="sm" variant="secondary" onClick={() => openEdit(provider)}><FiEdit2 /> Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => onDelete("providers", provider)}><FiTrash2 /> Hapus</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={close} title={editing ? "Edit provider" : "Tambah provider"} description="Base URL adalah alamat root API, bukan alamat halaman website." wide>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nama provider" required><TextInput value={form.name} onChange={(e) => { update("name", e.target.value); if (!editing) update("slug", e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} placeholder="Contoh: Dongworld" required /></Field>
            <Field label="Slug" required hint="unik"><TextInput value={form.slug} onChange={(e) => update("slug", e.target.value)} placeholder="dongworld" required /></Field>
          </div>
          <Field label="Base URL API" required={form.status !== "needs_config"} hint="https://api.contoh.com"><TextInput type="url" value={form.baseUrl} onChange={(e) => update("baseUrl", e.target.value)} placeholder="https://api.contoh.com" required={form.status !== "needs_config"} /></Field>
          <Field label="Deskripsi"><TextArea value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Jelaskan sumber data atau catatan konfigurasi..." /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Status"><Select value={form.status} onChange={(e) => update("status", e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option><option value="needs_config">Perlu konfigurasi</option></Select></Field>
            <div className="flex items-end pb-1"><Toggle checked={form.enabled} onChange={(value) => update("enabled", value)} label="Provider enabled" description="Dapat dipilih untuk situs dan pengujian" /></div>
          </div>
          <div className="flex justify-end gap-3 border-t border-white/[0.08] pt-5">
            <Button type="button" variant="secondary" onClick={close}><FiX /> Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : <><FiCheck /> Simpan Provider</>}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
