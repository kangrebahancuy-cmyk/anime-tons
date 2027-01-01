"use client";

import React, { useMemo, useState } from "react";
import { FiPlay, FiCopy, FiCheck, FiExternalLink, FiAlertCircle, FiCode, FiClock } from "react-icons/fi";
import { Badge, Button, Card, Field, PageHeader, Select, TextArea, TextInput } from "./ui";

function parseQuery(value) {
  const result = {};
  String(value || "").split(/[\n,&]+/).forEach((pair) => {
    const [key, ...rest] = pair.split("=");
    if (key?.trim()) result[key.trim()] = rest.join("=").trim();
  });
  return result;
}

function pathParameterNames(path) {
  return [...String(path || "").matchAll(/:([A-Za-z0-9_]+)(\?)?/g)].map((match) => ({ name: match[1], optional: Boolean(match[2]) }));
}

export default function ApiTester({ endpoints, providers, preset = null }) {
  const initialEndpoint = endpoints.find((endpoint) => endpoint.id === preset?.endpointId) || endpoints.find((endpoint) => endpoint.providerId === preset?.providerId && endpoint.capability === "home") || endpoints[0];
  const [providerId, setProviderId] = useState(initialEndpoint?.providerId || preset?.providerId || providers[0]?.id || "");
  const [endpointId, setEndpointId] = useState(initialEndpoint?.id || "");
  const [pathParams, setPathParams] = useState({});
  const [queryText, setQueryText] = useState("");
  const [method, setMethod] = useState(initialEndpoint?.method || "GET");
  const [urlOverride, setUrlOverride] = useState("");
  const [bodyText, setBodyText] = useState("{}");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const provider = providers.find((item) => item.id === providerId);
  const endpoint = endpoints.find((item) => item.id === endpointId);
  const availableEndpoints = useMemo(() => endpoints.filter((item) => item.providerId === providerId), [endpoints, providerId]);
  const parameters = pathParameterNames(endpoint?.path);

  const changeProvider = (value) => {
    setProviderId(value);
    const first = endpoints.find((item) => item.providerId === value);
    setEndpointId(first?.id || "");
    setPathParams({}); setQueryText(""); setResult(null); setError(""); setUrlOverride("");
    setMethod(first?.method || "GET");
  };
  const changeEndpoint = (value) => {
    setEndpointId(value);
    const next = endpoints.find((item) => item.id === value);
    setPathParams({}); setQueryText(""); setResult(null); setError(""); setUrlOverride("");
    setMethod(next?.method || "GET");
  };
  const runTest = async (event) => {
    event.preventDefault();
    setLoading(true); setError(""); setResult(null); setCopied(false);
    let body = {};
    try { body = bodyText.trim() ? JSON.parse(bodyText) : {}; } catch { setError("Body request harus berupa JSON yang valid."); setLoading(false); return; }
    try {
      const response = await fetch("/api/admin/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId, endpointId, pathParams, query: parseQuery(queryText), method, body, url: urlOverride || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pengujian gagal.");
      setResult(data);
    } catch (testError) { setError(testError.message); } finally { setLoading(false); }
  };
  const copy = async (value) => {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard may be unavailable */ }
  };

  return (
    <>
      <PageHeader eyebrow="Debug & validasi" title="API Tester" description="Uji endpoint upstream tanpa meninggalkan dashboard. Response ditampilkan apa adanya agar struktur data mudah diperiksa sebelum dijadikan profil." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card className="p-5 sm:p-6">
          <form onSubmit={runTest} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Provider" required><Select value={providerId} onChange={(e) => changeProvider(e.target.value)} required><option value="">Pilih provider</option>{providers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></Field>
              <Field label="Method"><Select value={method} onChange={(e) => setMethod(e.target.value)}>{["GET", "POST", "PUT", "PATCH", "DELETE"].map((item) => <option key={item}>{item}</option>)}</Select></Field>
            </div>
            <Field label="Endpoint" required><Select value={endpointId} onChange={(e) => changeEndpoint(e.target.value)} required><option value="">Pilih endpoint</option>{availableEndpoints.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.path}</option>)}</Select></Field>
            {endpoint && <div className="rounded-xl border border-white/[0.07] bg-black/10 p-4"><div className="flex flex-wrap items-center gap-2"><Badge tone="blue">{provider?.name}</Badge><span className="font-mono text-xs text-emerald-300">{endpoint.method}</span></div><code className="mt-3 block break-all text-xs leading-relaxed text-slate-300">{endpoint.path}</code>{endpoint.params && <p className="mt-2 text-xs text-slate-500">Parameter: <span className="font-mono text-slate-400">{endpoint.params}</span></p>}</div>}
            {parameters.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{parameters.map((parameter) => <Field key={parameter.name} label={`Path parameter: ${parameter.name}`} required={!parameter.optional}><TextInput value={pathParams[parameter.name] || ""} onChange={(e) => setPathParams((current) => ({ ...current, [parameter.name]: e.target.value }))} placeholder={parameter.name === "slug" ? "one-piece-sub-indonesia" : parameter.name} required={!parameter.optional} className="font-mono" /></Field>)}</div>}
            <Field label="Query parameters" hint="satu per baris atau pisahkan dengan &"><TextArea value={queryText} onChange={(e) => setQueryText(e.target.value)} placeholder={"page=1\nletter=A"} className="font-mono" /></Field>
            <Field label="URL override" hint="opsional, untuk endpoint custom"><TextInput value={urlOverride} onChange={(e) => setUrlOverride(e.target.value)} placeholder="https://api.contoh.com/custom/path" className="font-mono" /></Field>
            {!["GET", "HEAD"].includes(method) && <Field label="JSON body"><TextArea value={bodyText} onChange={(e) => setBodyText(e.target.value)} className="font-mono" /></Field>}
            {error && <div className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200"><FiAlertCircle className="mt-0.5 shrink-0" />{error}</div>}
            <Button type="submit" size="lg" className="w-full" disabled={loading || !provider?.baseUrl && !urlOverride}>{loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> Menguji upstream...</> : <><FiPlay /> Uji Endpoint</>}</Button>
            {!provider?.baseUrl && !urlOverride && <p className="text-center text-xs text-amber-300">Isi base URL provider atau gunakan URL override.</p>}
          </form>
        </Card>
        <Card className="min-h-[420px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4"><div><h2 className="text-sm font-bold text-white">Response inspector</h2><p className="mt-1 text-xs text-slate-500">Status, latency, URL, dan body response</p></div>{result && <Badge tone={result.ok ? "green" : "red"}>{result.status} {result.ok ? "OK" : "Error"}</Badge>}</div>
          {!result && !loading && <div className="flex h-[350px] flex-col items-center justify-center px-6 text-center"><div className="mb-4 rounded-2xl bg-white/[0.04] p-4 text-slate-600"><FiCode size={30} /></div><h3 className="text-sm font-semibold text-slate-300">Belum ada response</h3><p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">Pilih endpoint dan isi parameter yang diperlukan, lalu klik Uji Endpoint.</p></div>}
          {loading && <div className="flex h-[350px] flex-col items-center justify-center text-slate-500"><span className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-pink-500" /><p className="text-sm">Mengambil data dari upstream...</p></div>}
          {result && <div className="p-5">
            <div className="grid grid-cols-2 gap-3"><div className="rounded-lg bg-white/[0.03] p-3"><p className="text-[11px] uppercase tracking-wider text-slate-500">Status</p><p className="mt-1 font-mono text-sm text-white">{result.status} {result.statusText}</p></div><div className="rounded-lg bg-white/[0.03] p-3"><p className="text-[11px] uppercase tracking-wider text-slate-500">Latency</p><p className="mt-1 flex items-center gap-1.5 font-mono text-sm text-white"><FiClock className="text-pink-400" />{result.latency} ms</p></div></div>
            <div className="mt-4"><div className="mb-2 flex items-center justify-between"><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Requested URL</p><button onClick={() => copy(result.url)} className="flex items-center gap-1 text-xs text-slate-400 hover:text-white">{copied ? <FiCheck /> : <FiCopy />}{copied ? "Tersalin" : "Salin"}</button></div><a href={result.url} target="_blank" rel="noreferrer" className="flex items-start gap-2 break-all rounded-lg bg-black/20 p-3 font-mono text-[11px] leading-relaxed text-sky-400 hover:text-sky-300">{result.url}<FiExternalLink className="mt-0.5 shrink-0" /></a></div>
            <div className="mt-4"><p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Response body</p><pre className="max-h-[430px] overflow-auto rounded-xl border border-white/[0.07] bg-[#0d1018] p-4 font-mono text-[11px] leading-relaxed text-slate-300">{typeof result.data === "string" ? result.data : JSON.stringify(result.data, null, 2)}</pre></div>
          </div>}
        </Card>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-600">Perhatikan rate limit upstream. Pengujian dilakukan dari server aplikasi; jangan menguji endpoint secara berulang tanpa jeda.</p>
    </>
  );
}
