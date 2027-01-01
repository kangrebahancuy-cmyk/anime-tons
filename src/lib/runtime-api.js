import "server-only";

import { readState } from "@/lib/admin/store";
import { buildEndpointUrl } from "@/lib/admin/url";
import { normalizeAnimeList, normalizeDetail, normalizeEpisode } from "@/lib/normalize";

const LEGACY_PATHS = {
  home: "/home",
  ongoing: "/ongoing",
  completed: "/completed",
  latest: "/latest",
  popular: "/popular",
  search: "/search",
  detail: "/detail",
  episode: "/episode",
  list: "/animelist",
  batch: "/batch",
};

function pathParameters(endpoint) {
  return [...String(endpoint?.path || "").matchAll(/:([A-Za-z0-9_]+)(\?)?/g)].map((match) => ({ name: match[1], optional: Boolean(match[2]) }));
}

function sourceParams(endpoint, source) {
  const params = {};
  pathParameters(endpoint).forEach(({ name }) => {
    if (!["page", "letter", "year", "season"].includes(name)) params[name] = source;
  });
  return params;
}

function endpointFor(state, providerId, capability, endpointId) {
  if (endpointId) return state.endpoints.find((endpoint) => endpoint.id === endpointId && endpoint.providerId === providerId && endpoint.enabled) || null;
  const aliases = {
    list: ["list", "animelist", "allAnime"],
    latest: ["latest", "recent", "home"],
    home: ["home"],
    ongoing: ["ongoing"],
    completed: ["completed"],
    detail: ["detail", "seriesDetail", "filmDetail"],
    episode: ["episode"],
    batch: ["batch"],
  };
  const capabilities = aliases[capability] || [capability];
  for (const name of capabilities) {
    const endpoint = state.endpoints.find((item) => item.providerId === providerId && item.capability === name && item.enabled);
    if (endpoint) return endpoint;
  }
  return null;
}

async function requestJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, { cache: "no-store", headers: { Accept: "application/json" }, signal: controller.signal });
    if (!response.ok) throw new Error(`Upstream API merespons dengan status ${response.status}.`);
    const raw = await response.text();
    try { return JSON.parse(raw); } catch { return { data: raw }; }
  } finally { clearTimeout(timeout); }
}

export async function fetchProviderEndpoint({ providerId, capability, endpointId, source = "", pathParams = {}, query = {} }) {
  const state = await readState();
  const provider = state.providers.find((item) => item.id === providerId);
  if (!provider) throw new Error("Provider tidak ditemukan.");
  const endpoint = endpointFor(state, provider.id, capability, endpointId);
  let url;
  if (endpoint) {
    const resolvedParams = { ...sourceParams(endpoint, source), ...pathParams };
    url = buildEndpointUrl(provider, endpoint, resolvedParams, query);
  } else if (provider.id === "animasu" && process.env.NEXT_PUBLIC_API_URL && LEGACY_PATHS[capability]) {
    // Backward compatibility for the original single-provider installation.
    const legacyPath = LEGACY_PATHS[capability];
    const suffix = capability === "search" || capability === "detail" || capability === "episode" || capability === "batch" ? `/${encodeURIComponent(source)}` : "";
    url = `${process.env.NEXT_PUBLIC_API_URL.replace(/\/+$/, "")}${legacyPath}${suffix}`;
  } else {
    throw new Error(`Provider ${provider.name} belum memiliki endpoint ${capability} yang aktif.`);
  }
  const payload = await requestJson(url);
  return { payload, provider, endpoint, url };
}

function listRequestOptions(endpoint, { page = 1, letter = "", keyword = "" } = {}) {
  const pathParams = {};
  const query = {};
  const names = pathParameters(endpoint).map((parameter) => parameter.name);
  names.forEach((name) => {
    if (name === "page") pathParams.page = page;
    else if (name === "letter") pathParams.letter = letter || "A";
    else if (name === "slug" && endpoint.capability === "list") pathParams.slug = letter || "A";
    else if (["keyword", "query"].includes(name) && endpoint.capability === "search") pathParams[name] = keyword;
  });
  if (!names.includes("page") && String(endpoint.params || "").includes("page")) {
    query.page = endpoint.providerId === "animein" && endpoint.capability === "search" ? Math.max(0, page - 1) : page;
  }
  if (endpoint.capability === "search" && !names.some((name) => ["keyword", "query"].includes(name))) {
    const key = endpoint.providerId === "animein" ? "keyword" : ["samehadaku", "winbu", "animekompi"].includes(endpoint.providerId) ? "q" : "keyword";
    query[key] = keyword;
  }
  if (letter && endpoint.capability === "list" && !names.includes("letter") && !names.includes("slug")) {
    query[["alqanime", "anoboy"].includes(endpoint.providerId) ? "show" : "letter"] = letter;
  }
  return { pathParams, query };
}

export async function fetchActiveList(capability, options = {}) {
  const state = await readState();
  const provider = state.providers.find((item) => item.id === state.settings.activeProviderId) || state.providers.find((item) => item.enabled && item.baseUrl);
  if (!provider) throw new Error("Belum ada provider situs yang aktif.");
  const endpoint = endpointFor(state, provider.id, capability);
  if (!endpoint) throw new Error(`Provider ${provider.name} belum memiliki endpoint ${capability}.`);
  const request = listRequestOptions(endpoint, options);
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability, endpointId: endpoint.id, ...request });
  return { ...result, items: normalizeAnimeList(result.payload) };
}

export async function getAnimeDetail(slug) {
  const state = await readState();
  const publishedProfiles = state.profiles.filter((item) => item.status === "published");
  const profile = publishedProfiles.find((item) => item.slug === slug)
    || publishedProfiles.find((item) => item.providerSlug === slug && item.providerId === state.settings.activeProviderId)
    || publishedProfiles.find((item) => item.providerSlug === slug);
  const providerId = profile?.providerId || state.settings.activeProviderId;
  const provider = state.providers.find((item) => item.id === providerId) || state.providers.find((item) => item.enabled && item.baseUrl);
  if (!provider) throw new Error("Provider untuk detail anime tidak ditemukan.");
  const endpoint = endpointFor(state, provider.id, "detail", profile?.endpointId);
  const source = profile?.providerSlug || slug;
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability: "detail", endpointId: endpoint?.id, source });
  return normalizeDetail(result.payload, { slug: profile?.slug || slug, title: profile?.title, poster: profile?.poster, synopsis: profile?.synopsis, providerId: provider.id, profile: profile || null });
}

export async function getActiveEpisode(slug, providerId) {
  const state = await readState();
  const provider = state.providers.find((item) => item.id === providerId) || state.providers.find((item) => item.id === state.settings.activeProviderId) || state.providers.find((item) => item.enabled && item.baseUrl);
  if (!provider) throw new Error("Provider episode tidak ditemukan.");
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability: "episode", source: slug });
  return { ...normalizeEpisode(result.payload), providerId: provider.id, providerName: provider.name };
}

export async function getActiveBatch(slug) {
  const state = await readState();
  const provider = state.providers.find((item) => item.id === state.settings.activeProviderId) || state.providers.find((item) => item.enabled && item.baseUrl);
  if (!provider) throw new Error("Provider batch tidak ditemukan.");
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability: "batch", source: slug });
  return result.payload;
}
