import "server-only";

import { randomUUID } from "node:crypto";
import { mutateState } from "./store";
import { isHttpUrl, slugify } from "./url";

const COLLECTIONS = new Set(["providers", "endpoints", "profiles"]);
const METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const STATUSES = new Set(["active", "inactive", "needs_config"]);

function text(value, fallback = "") {
  return value === undefined || value === null ? fallback : String(value).trim();
}

function booleanValue(value, fallback = false) {
  if (value === undefined) return fallback;
  return value === true || value === "true" || value === "on" || value === 1;
}

function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function required(value, label) {
  if (!text(value)) fail(`${label} wajib diisi.`);
  return text(value);
}

function logActivity(state, action, entity, message) {
  state.activity.unshift({
    id: randomUUID(),
    action,
    entity,
    message,
    createdAt: new Date().toISOString(),
  });
  state.activity = state.activity.slice(0, 150);
}

function assertProvider(state, providerId) {
  const provider = state.providers.find((item) => item.id === providerId);
  if (!provider) fail("Provider tidak ditemukan.");
  return provider;
}

function assertEndpoint(state, endpointId) {
  const endpoint = state.endpoints.find((item) => item.id === endpointId);
  if (!endpoint) fail("Endpoint tidak ditemukan.");
  return endpoint;
}

export function validateProvider(input = {}, state, existing = null) {
  const name = required(input.name ?? existing?.name, "Nama provider");
  const slug = slugify(input.slug ?? existing?.slug ?? name);
  if (!slug) fail("Slug provider tidak valid.");
  const baseUrl = text(input.baseUrl ?? existing?.baseUrl);
  const status = text(input.status ?? existing?.status ?? (baseUrl ? "active" : "needs_config"));
  if (!STATUSES.has(status)) fail("Status provider tidak valid.");
  if (baseUrl && !isHttpUrl(baseUrl)) fail("Base URL provider harus berupa URL http/https yang valid.");
  if (status !== "needs_config" && !baseUrl) fail("Base URL provider wajib diisi untuk status aktif.");
  if (state.providers.some((item) => item.id !== existing?.id && item.slug === slug)) {
    fail("Slug provider sudah digunakan.", 409);
  }
  return {
    name,
    slug,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    description: text(input.description ?? existing?.description),
    enabled: booleanValue(input.enabled ?? existing?.enabled, true),
    status,
  };
}

export function validateEndpoint(input = {}, state, existing = null) {
  const providerId = text(input.providerId ?? existing?.providerId);
  assertProvider(state, providerId);
  const name = required(input.name ?? existing?.name, "Nama endpoint");
  const path = required(input.path ?? existing?.path, "Path endpoint");
  if (!path.startsWith("/")) fail("Path endpoint harus diawali dengan /.");
  const method = text(input.method ?? existing?.method ?? "GET").toUpperCase();
  if (!METHODS.has(method)) fail("Method endpoint tidak didukung.");
  if (state.endpoints.some((item) => item.id !== existing?.id && item.providerId === providerId && item.method === method && item.path === path)) {
    fail("Endpoint dengan provider, method, dan path yang sama sudah ada.", 409);
  }
  return {
    providerId,
    name,
    path,
    method,
    capability: text(input.capability ?? existing?.capability ?? "other") || "other",
    params: text(input.params ?? existing?.params),
    example: text(input.example ?? existing?.example),
    description: text(input.description ?? existing?.description ?? name),
    isCustom: booleanValue(input.isCustom ?? existing?.isCustom, true),
    enabled: booleanValue(input.enabled ?? existing?.enabled, true),
  };
}

export function validateProfile(input = {}, state, existing = null) {
  const title = required(input.title ?? existing?.title, "Judul anime");
  const slug = slugify(input.slug ?? existing?.slug ?? title);
  if (!slug) fail("Slug profil tidak valid.");
  const providerId = text(input.providerId ?? existing?.providerId);
  assertProvider(state, providerId);
  const providerSlug = required(input.providerSlug ?? existing?.providerSlug, "Slug / ID dari provider");
  const endpointId = text(input.endpointId !== undefined ? input.endpointId : existing?.endpointId) || null;
  if (endpointId) {
    const endpoint = assertEndpoint(state, endpointId);
    if (endpoint.providerId !== providerId) fail("Endpoint detail harus milik provider yang sama dengan profil.");
  }
  const poster = text(input.poster ?? existing?.poster);
  if (poster && !isHttpUrl(poster)) fail("URL poster harus berupa URL http/https yang valid.");
  const status = text(input.status ?? existing?.status ?? "draft");
  if (!["draft", "published"].includes(status)) fail("Status profil tidak valid.");
  if (state.profiles.some((item) => item.id !== existing?.id && item.slug === slug)) {
    fail("Slug profil sudah digunakan.", 409);
  }
  return {
    title,
    slug,
    providerId,
    endpointId,
    providerSlug,
    poster,
    synopsis: text(input.synopsis ?? existing?.synopsis),
    status,
    featured: booleanValue(input.featured ?? existing?.featured, false),
  };
}

function collectionFor(collection) {
  if (!COLLECTIONS.has(collection)) fail("Jenis data tidak dikenal.");
  return collection;
}

export async function createEntity(collection, input) {
  collectionFor(collection);
  return mutateState((state) => {
    let item;
    if (collection === "providers") {
      const values = validateProvider(input, state);
      item = { id: randomUUID(), ...values, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      state.providers.unshift(item);
    } else if (collection === "endpoints") {
      const values = validateEndpoint(input, state);
      item = { id: randomUUID(), ...values, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      state.endpoints.unshift(item);
    } else {
      const values = validateProfile(input, state);
      item = { id: randomUUID(), ...values, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      state.profiles.unshift(item);
      if (item.status === "published" && item.featured && !state.settings.activeProfileId) state.settings.activeProfileId = item.id;
    }
    logActivity(state, `${collection}.created`, collection, `${collection === "providers" ? "Provider" : collection === "endpoints" ? "Endpoint" : "Profil"} ${item.name || item.title} ditambahkan.`);
    return item;
  });
}

export async function updateEntity(collection, id, input) {
  collectionFor(collection);
  return mutateState((state) => {
    const items = state[collection];
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) fail("Data tidak ditemukan.", 404);
    const existing = items[index];
    let values;
    if (collection === "providers") values = validateProvider(input, state, existing);
    else if (collection === "endpoints") values = validateEndpoint(input, state, existing);
    else values = validateProfile(input, state, existing);
    const updated = { ...existing, ...values, updatedAt: new Date().toISOString() };
    items[index] = updated;
    if (collection === "providers" && !updated.enabled && state.settings.activeProviderId === id) {
      state.settings.activeProviderId = state.providers.find((provider) => provider.enabled && provider.baseUrl && provider.id !== id)?.id || null;
    }
    if (collection === "endpoints" && updated.providerId !== existing.providerId) {
      state.profiles.forEach((profile) => {
        if (profile.endpointId === id && profile.providerId !== updated.providerId) profile.endpointId = null;
      });
    }
    logActivity(state, `${collection}.updated`, collection, `${collection === "providers" ? "Provider" : collection === "endpoints" ? "Endpoint" : "Profil"} ${updated.name || updated.title} diperbarui.`);
    return updated;
  });
}

export async function deleteEntity(collection, id) {
  collectionFor(collection);
  return mutateState((state) => {
    const index = state[collection].findIndex((item) => item.id === id);
    if (index < 0) fail("Data tidak ditemukan.", 404);
    if (collection === "providers") {
      const relatedProfiles = state.profiles.filter((profile) => profile.providerId === id).length;
      const relatedEndpoints = state.endpoints.filter((endpoint) => endpoint.providerId === id).length;
      if (relatedProfiles || relatedEndpoints) {
        fail(`Provider masih dipakai oleh ${relatedProfiles} profil dan ${relatedEndpoints} endpoint. Pindahkan atau hapus data terkait dahulu.`, 409);
      }
      if (state.settings.activeProviderId === id) state.settings.activeProviderId = null;
    }
    if (collection === "endpoints" && state.profiles.some((profile) => profile.endpointId === id)) {
      fail("Endpoint masih dipakai oleh profil anime. Pilih endpoint lain pada profil terlebih dahulu.", 409);
    }
    const [removed] = state[collection].splice(index, 1);
    if (collection === "profiles" && state.settings.activeProfileId === id) state.settings.activeProfileId = null;
    logActivity(state, `${collection}.deleted`, collection, `${collection === "providers" ? "Provider" : collection === "endpoints" ? "Endpoint" : "Profil"} ${removed.name || removed.title} dihapus.`);
    return removed;
  });
}

export async function updateSettings(input) {
  return mutateState((state) => {
    const next = { ...state.settings };
    if (input.siteName !== undefined) next.siteName = required(input.siteName, "Nama situs");
    if (input.itemsPerPage !== undefined) next.itemsPerPage = Math.min(50, Math.max(4, Number(input.itemsPerPage) || 12));
    if (input.activeProviderId !== undefined) {
      const provider = state.providers.find((item) => item.id === input.activeProviderId);
      if (!provider) fail("Provider aktif tidak ditemukan.");
      if (!provider.enabled) fail("Aktifkan provider terlebih dahulu sebelum menjadikannya provider situs.");
      if (!provider.baseUrl) fail("Isi base URL provider sebelum menjadikannya provider situs.");
      next.activeProviderId = provider.id;
    }
    if (input.activeProfileId !== undefined) {
      if (input.activeProfileId === "" || input.activeProfileId === null) next.activeProfileId = null;
      else {
        const profile = state.profiles.find((item) => item.id === input.activeProfileId);
        if (!profile) fail("Profil aktif tidak ditemukan.");
        if (profile.status !== "published") fail("Hanya profil published yang dapat dijadikan profil unggulan.");
        next.activeProfileId = profile.id;
      }
    }
    state.settings = next;
    logActivity(state, "settings.updated", "settings", "Pengaturan provider dan profil situs diperbarui.");
    return next;
  });
}

export async function recordActivity(action, entity, message) {
  return mutateState((state) => {
    logActivity(state, action, entity, message);
    return state.activity[0];
  });
}
