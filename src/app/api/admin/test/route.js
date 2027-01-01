import { NextResponse } from "next/server";
import { adminGuard, apiError, readJson } from "@/lib/admin/api-helpers";
import { readState } from "@/lib/admin/store";
import { buildEndpointUrl, isHttpUrl } from "@/lib/admin/url";
import { recordActivity } from "@/lib/admin/service";

export const maxDuration = 30;

export async function POST(request) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const state = await readState();
    const provider = state.providers.find((item) => item.id === body.providerId);
    const endpoint = state.endpoints.find((item) => item.id === body.endpointId);
    if (!provider || !endpoint) return NextResponse.json({ error: "Provider atau endpoint tidak ditemukan." }, { status: 404 });
    if (endpoint.providerId !== provider.id) return NextResponse.json({ error: "Endpoint tidak milik provider tersebut." }, { status: 400 });
    const url = body.url ? String(body.url) : buildEndpointUrl(provider, endpoint, body.pathParams || {}, body.query || {});
    if (!isHttpUrl(url)) return NextResponse.json({ error: "URL pengujian harus berupa http/https." }, { status: 400 });
    const method = String(body.method || endpoint.method || "GET").toUpperCase();
    const startedAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let upstream;
    try {
      upstream = await fetch(url, {
        method,
        headers: { Accept: "application/json", "User-Agent": "AnimeTons-Admin-Tester/1.0" },
        body: ["GET", "HEAD"].includes(method) ? undefined : JSON.stringify(body.body || {}),
        cache: "no-store",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = raw.slice(0, 20000); }
    await recordActivity("endpoint.tested", "endpoints", `Endpoint ${endpoint.name} diuji (${upstream.status}).`);
    return NextResponse.json({
      ok: upstream.ok,
      status: upstream.status,
      statusText: upstream.statusText,
      latency: Date.now() - startedAt,
      url,
      data,
    });
  } catch (error) {
    if (error.name === "AbortError") return NextResponse.json({ error: "Upstream melebihi batas waktu 20 detik." }, { status: 504 });
    return apiError(error);
  }
}
