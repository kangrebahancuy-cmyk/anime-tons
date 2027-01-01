export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function joinUrl(baseUrl, endpointPath) {
  if (!baseUrl) throw new Error("Base URL provider belum diisi.");
  if (!endpointPath?.startsWith("/")) throw new Error("Path endpoint harus diawali dengan /.");
  return `${baseUrl.replace(/\/+$/, "")}${endpointPath}`;
}

export function buildEndpointUrl(provider, endpoint, pathParams = {}, query = {}) {
  if (!provider) throw new Error("Provider tidak ditemukan.");
  if (!endpoint) throw new Error("Endpoint tidak ditemukan.");
  let path = endpoint.path;
  const requiredParams = [];
  let omittedOptional = false;

  path = path.replace(/:([A-Za-z0-9_]+)(\?)?/g, (match, name, optional) => {
    const value = pathParams?.[name];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return encodeURIComponent(String(value).trim());
    }
    if (optional) {
      omittedOptional = true;
      return "";
    }
    requiredParams.push(name);
    return match;
  });

  // Clean up slashes left behind by an omitted optional path segment.
  path = path.replace(/\/+/g, "/");
  if (omittedOptional && path.endsWith("/")) path = path.replace(/\/+$/, "");
  if (requiredParams.length) {
    throw new Error(`Parameter path wajib belum diisi: ${requiredParams.join(", ")}`);
  }
  if (path.includes(":")) {
    throw new Error("Path endpoint masih mengandung parameter yang belum dikenali.");
  }

  const url = new URL(joinUrl(provider.baseUrl, path));
  const values = { ...(endpoint.defaultQuery || {}), ...(query || {}) };
  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, String(item)));
    else url.searchParams.set(key, String(value));
  });
  return url.toString();
}

export function parseQueryString(value) {
  const result = {};
  if (!value) return result;
  String(value).split(/[&\n,]+/).forEach((pair) => {
    const [key, ...rest] = pair.split("=");
    if (!key?.trim()) return;
    result[key.trim()] = rest.join("=").trim();
  });
  return result;
}
