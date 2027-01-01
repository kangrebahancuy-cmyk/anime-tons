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

// Some providers expose a home/latest feed instead of separate ongoing and
// completed feeds. Resolve the actual endpoint before making the request so a
// profile/provider switch cannot silently fall back to the old provider.
const CAPABILITY_ALIASES = {
  home: ["home", "latest", "recent", "ongoing"],
  ongoing: ["ongoing", "home", "latest", "recent"],
  completed: ["completed", "home", "latest", "recent"],
  latest: ["latest", "recent", "home", "ongoing"],
  popular: ["popular", "home", "latest"],
  list: ["list", "animelist", "allAnime", "home"],
  detail: ["detail", "seriesDetail", "filmDetail"],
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
  if (endpointId) {
    return state.endpoints.find((endpoint) => endpoint.id === endpointId && endpoint.providerId === providerId && endpoint.enabled) || null;
  }
  const requestedCapabilities = Array.isArray(capability) ? capability : [capability];
  for (const requestedCapability of requestedCapabilities) {
    const capabilities = CAPABILITY_ALIASES[requestedCapability] || [requestedCapability];
    for (const name of capabilities) {
      const endpoint = state.endpoints.find((item) => item.providerId === providerId && item.capability === name && item.enabled);
      if (endpoint) return endpoint;
    }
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

function legacyPathFor(provider, capability) {
  return provider.id === "animasu" && process.env.NEXT_PUBLIC_API_URL ? LEGACY_PATHS[capability] || null : null;
}

function publicProvider(provider) {
  return provider ? { id: provider.id, name: provider.name, slug: provider.slug, baseUrl: provider.baseUrl } : null;
}

function publicProfile(profile, state) {
  const provider = state.providers.find((item) => item.id === profile.providerId);
  const endpoint = state.endpoints.find((item) => item.id === profile.endpointId && item.providerId === profile.providerId && item.enabled);
  return {
    id: profile.id,
    slug: profile.slug,
    title: profile.title,
    providerId: profile.providerId,
    providerName: provider?.name || "Provider tidak dikenal",
    providerSlug: profile.providerSlug,
    endpointId: endpoint?.id || null,
    endpointName: endpoint?.name || null,
    endpointPath: endpoint?.path || null,
  };
}

/** Return only published profiles and usable providers for the public switcher. */
export async function getRuntimeOptions() {
  const state = await readState();
  const usableProviders = state.providers.filter((provider) => provider.enabled && provider.baseUrl);
  const usableProviderIds = new Set(usableProviders.map((provider) => provider.id));
  return {
    defaultProviderId: usableProviderIds.has(state.settings.activeProviderId) ? state.settings.activeProviderId : usableProviders[0]?.id || null,
    providers: usableProviders.map(publicProvider),
    profiles: state.profiles
      .filter((profile) => profile.status === "published" && usableProviderIds.has(profile.providerId))
      .map((profile) => publicProfile(profile, state)),
  };
}

function searchParam(searchParams, key) {
  if (!searchParams) return undefined;
  if (typeof searchParams.get === "function") return searchParams.get(key) || undefined;
  return searchParams[key] || undefined;
}

export function runtimeContextFromSearchParams(searchParams) {
  return {
    profileId: searchParam(searchParams, "profile") || undefined,
    providerId: searchParam(searchParams, "provider") || undefined,
  };
}

export function runtimeQueryFromSearchParams(searchParams) {
  const context = runtimeContextFromSearchParams(searchParams);
  const query = new URLSearchParams();
  // A profile is the most specific selection. If both are present, its provider
  // and endpoint are authoritative rather than a conflicting provider query.
  if (context.profileId) query.set("profile", context.profileId);
  else if (context.providerId) query.set("provider", context.providerId);
  const value = query.toString();
  return value ? `?${value}` : "";
}

/** Resolve a request-local profile/provider without changing admin settings. */
export async function resolveRuntimeContext(context = {}) {
  const state = await readState();
  const profileKey = context.profileId || context.profileSlug || context.profile;
  const requestedProfile = profileKey
    ? state.profiles.find((profile) => profile.status === "published" && (profile.id === profileKey || profile.slug === profileKey))
    : null;
  if (profileKey && !requestedProfile) throw new Error("Profil tidak ditemukan atau belum di-publish.");

  const requestedProviderId = requestedProfile?.providerId || context.providerId || state.settings.activeProviderId;
  let provider = state.providers.find((item) => item.id === requestedProviderId);
  if (!requestedProfile && !context.providerId && (!provider || !provider.enabled || !provider.baseUrl)) {
    provider = state.providers.find((item) => item.enabled && item.baseUrl);
  }
  if (!provider) throw new Error("Provider untuk profil tidak ditemukan.");
  if (!provider.enabled || !provider.baseUrl) throw new Error(`Provider ${provider.name} belum diaktifkan atau belum memiliki base URL.`);

  return {
    state,
    profile: requestedProfile,
    provider,
    endpointId: requestedProfile?.endpointId || null,
  };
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
  } else if (legacyPathFor(provider, capability)) {
    // Backward compatibility for the original single-provider installation.
    const legacyPath = legacyPathFor(provider, capability);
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
  const { state, provider, profile } = await resolveRuntimeContext(options);
  const endpoint = endpointFor(state, provider.id, capability);
  if (!endpoint) throw new Error(`Provider ${provider.name} belum memiliki endpoint ${capability}.`);
  const request = listRequestOptions(endpoint, options);
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability: endpoint.capability, endpointId: endpoint.id, ...request });
  return {
    ...result,
    profile,
    requestedCapability: capability,
    resolvedCapability: endpoint.capability,
    items: normalizeAnimeList(result.payload),
  };
}

export async function getAnimeDetail(slug, context = {}) {
  const resolved = await resolveRuntimeContext(context);
  const { state } = resolved;
  const selectedProfile = resolved.profile;
  const publishedProfiles = state.profiles.filter((item) => item.status === "published");
  let profile = null;

  if (selectedProfile) {
    // The selected profile describes its own detail URL. Other cards on the
    // same provider still use the selected provider with their own slug.
    if (slug === selectedProfile.slug || slug === selectedProfile.providerSlug) profile = selectedProfile;
  } else {
    const providerId = context.providerId || resolved.provider.id;
    profile = publishedProfiles.find((item) => item.slug === slug && item.providerId === providerId)
      || publishedProfiles.find((item) => item.providerSlug === slug && item.providerId === providerId)
      || (!context.providerId && (publishedProfiles.find((item) => item.slug === slug) || publishedProfiles.find((item) => item.providerSlug === slug))) || null;
  }

  const provider = profile ? state.providers.find((item) => item.id === profile.providerId) : resolved.provider;
  if (!provider || !provider.enabled || !provider.baseUrl) throw new Error("Provider untuk detail anime tidak tersedia.");
  const endpoint = endpointFor(state, provider.id, "detail", profile?.endpointId);
  const legacyPath = !profile?.endpointId ? legacyPathFor(provider, "detail") : null;
  if (!endpoint && !legacyPath) throw new Error(`Provider ${provider.name} belum memiliki endpoint detail yang aktif.`);
  const source = profile?.providerSlug || slug;
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability: endpoint?.capability || "detail", endpointId: endpoint?.id, source });
  return {
    ...normalizeDetail(result.payload, { slug: profile?.slug || slug, title: profile?.title, poster: profile?.poster, synopsis: profile?.synopsis, providerId: provider.id, profile: profile || null }),
    providerName: provider.name,
    endpoint: endpoint ? { id: endpoint.id, name: endpoint.name, path: endpoint.path } : { id: null, name: "Legacy API", path: legacyPath },
    profile: profile || null,
  };
}

export async function getActiveEpisode(slug, context = {}) {
  if (typeof context === "string") context = { providerId: context };
  const { state, provider, profile } = await resolveRuntimeContext(context);
  const endpoint = endpointFor(state, provider.id, "episode");
  const legacyPath = legacyPathFor(provider, "episode");
  if (!endpoint && !legacyPath) throw new Error(`Provider ${provider.name} belum memiliki endpoint episode.`);
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability: endpoint?.capability || "episode", endpointId: endpoint?.id, source: slug });
  return { ...normalizeEpisode(result.payload), providerId: provider.id, providerName: provider.name, profileId: profile?.id || null, endpoint: endpoint ? { id: endpoint.id, path: endpoint.path } : { id: null, path: legacyPath } };
}

export async function getActiveBatch(slug, context = {}) {
  if (typeof context === "string") context = { providerId: context };
  const { state, provider, profile } = await resolveRuntimeContext(context);
  const endpoint = endpointFor(state, provider.id, "batch");
  const legacyPath = legacyPathFor(provider, "batch");
  if (!endpoint && !legacyPath) throw new Error(`Provider ${provider.name} belum memiliki endpoint batch.`);
  const result = await fetchProviderEndpoint({ providerId: provider.id, capability: endpoint?.capability || "batch", endpointId: endpoint?.id, source: slug });
  const metadata = { providerId: provider.id, providerName: provider.name, profile, endpoint: endpoint ? { id: endpoint.id, path: endpoint.path } : { id: null, path: legacyPath } };
  if (result.payload && typeof result.payload === "object" && !Array.isArray(result.payload)) return { ...result.payload, ...metadata };
  return { data: result.payload, ...metadata };
}
