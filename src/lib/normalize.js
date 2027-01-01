function objectAt(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}

function firstArray(...values) {
  for (const value of values) {
    if (Array.isArray(value)) return value;
    const nested = objectAt(value);
    if (nested) {
      for (const key of ["animes", "animeList", "results", "data", "items", "list"]) {
        if (Array.isArray(nested[key])) return nested[key];
      }
    }
  }
  return [];
}

function cleanSlug(value) {
  if (value === undefined || value === null) return "";
  const stringValue = String(value);
  if (/^https?:\/\//.test(stringValue)) {
    try { return new URL(stringValue).pathname.split("/").filter(Boolean).pop() || stringValue; } catch { return stringValue; }
  }
  return stringValue.split("/").filter(Boolean).pop() || stringValue;
}

export function normalizeAnime(item) {
  const raw = objectAt(item?.anime) || objectAt(item) || {};
  const slug = cleanSlug(raw.slug || raw.id || raw.href || raw.url || raw.animeId || raw.movieId || raw.seriesId);
  return {
    ...raw,
    slug,
    title: raw.title || raw.name || raw.judul || raw.animeTitle || "Tanpa judul",
    poster: raw.poster || raw.image || raw.imageUrl || raw.thumbnail || raw.cover || raw.coverUrl || raw.img || raw.posterUrl || "",
    episode: raw.episode || raw.currentEpisode || raw.episodeNumber || raw.eps || raw.latestEpisode || "",
    type: raw.type || raw.tipe || raw.format || "",
    statusOrDay: raw.statusOrDay || raw.release_day || raw.day || raw.status || "",
  };
}

export function normalizeAnimeList(payload) {
  let items = firstArray(payload?.animes, payload?.results, payload?.items, payload?.data, payload?.animeList, payload);
  if (!items.length && objectAt(payload?.data)) {
    items = firstArray(payload.data.animes, payload.data.results, payload.data.items, payload.data.list, payload.data.data);
  }
  // A-Z endpoints sometimes return groups instead of a flat list.
  if (items.length && items.every((item) => objectAt(item) && Array.isArray(item.animeList))) {
    items = items.flatMap((group) => group.animeList);
  }
  return items.map(normalizeAnime).filter((item) => item.title && item.slug);
}

export function normalizeDetail(payload, fallback = {}) {
  const data = objectAt(payload?.data);
  const detail = objectAt(payload?.detail) || objectAt(data?.detail) || objectAt(data?.anime) || objectAt(payload?.anime) || data || objectAt(payload) || {};
  const rawEpisodes = firstArray(detail.episodes, detail.episodeList, detail.episode, data?.episodes, data?.episode, payload?.episodes, payload?.episode);
  const episodes = rawEpisodes.map((episode, index) => {
    const raw = objectAt(episode) || { title: String(episode) };
    return {
      ...raw,
      slug: cleanSlug(raw.slug || raw.id || raw.episodeId || raw.href || raw.url) || `${fallback.slug || "episode"}-episode-${index + 1}`,
      name: raw.name || raw.title || raw.judul || `Episode ${index + 1}`,
    };
  });
  return {
    ...detail,
    title: detail.title || detail.name || detail.judul || fallback.title || "Detail Anime",
    slug: fallback.slug || cleanSlug(detail.slug || detail.id) || fallback.providerSlug || "",
    poster: detail.poster || detail.image || detail.imageUrl || detail.thumbnail || detail.cover || detail.coverUrl || fallback.poster || "",
    synopsis: detail.synopsis || detail.sinopsis || detail.description || detail.overview || fallback.synopsis || "",
    episodes,
    batch: detail.batch || payload?.batch || data?.batch || null,
    providerId: fallback.providerId,
    profile: fallback.profile || null,
  };
}

export function normalizeEpisode(payload) {
  const data = objectAt(payload?.data) || {};
  const rawStreams = firstArray(payload?.streams, data?.streams, data?.servers, payload?.servers, data?.stream, payload?.stream);
  let streams = rawStreams.map((stream, index) => {
    if (typeof stream === "string") return { name: `Server ${index + 1}`, url: stream };
    const raw = objectAt(stream) || {};
    const url = raw.url || raw.embed || raw.embedUrl || raw.iframe || raw.link || raw.streamUrl || raw.stream_url || raw.src || raw.player;
    return { ...raw, name: raw.name || raw.title || `Server ${index + 1}`, url: url || "" };
  }).filter((stream) => stream.url);
  if (!streams.length) {
    const singleUrl = data.url || data.embed || payload.url || payload.embed;
    if (singleUrl) streams = [{ name: "Server 1", url: singleUrl }];
  }
  return {
    ...payload,
    title: payload.title || data.title || data.name || payload.name || "Episode",
    streams,
  };
}
