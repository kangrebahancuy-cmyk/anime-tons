"use client";

import React, { useEffect } from "react";
import { FiX, FiAlertCircle, FiCheckCircle, FiLoader } from "react-icons/fi";

export function Button({ children, variant = "primary", size = "md", className = "", ...props }) {
  const variants = {
    primary: "bg-pink-600 text-white hover:bg-pink-500 shadow-sm shadow-pink-950/20",
    secondary: "bg-white/[0.06] text-slate-200 border border-white/10 hover:bg-white/[0.12] hover:text-white",
    ghost: "text-slate-400 hover:text-white hover:bg-white/[0.06]",
    danger: "bg-red-500/10 text-red-300 border border-red-400/20 hover:bg-red-500/20",
    success: "bg-emerald-500/10 text-emerald-300 border border-emerald-400/20 hover:bg-emerald-500/20",
  };
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-5 py-3 text-sm" };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = "slate", className = "" }) {
  const tones = {
    slate: "bg-slate-500/10 text-slate-300 border-slate-400/20",
    green: "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
    pink: "bg-pink-500/10 text-pink-300 border-pink-400/20",
    amber: "bg-amber-500/10 text-amber-300 border-amber-400/20",
    red: "bg-red-500/10 text-red-300 border-red-400/20",
    blue: "bg-sky-500/10 text-sky-300 border-sky-400/20",
    violet: "bg-violet-500/10 text-violet-300 border-violet-400/20",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none ${tones[tone]} ${className}`}>{children}</span>;
}

export function Card({ children, className = "" }) {
  return <div className={`rounded-2xl border border-white/[0.08] bg-[#151824]/95 shadow-xl shadow-black/10 ${className}`}>{children}</div>;
}

export function Field({ label, hint, required, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-300">
        <span>{label}{required && <span className="ml-1 text-pink-400">*</span>}</span>
        {hint && <span className="font-normal text-slate-500">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export const inputClass = "w-full rounded-lg border border-white/10 bg-[#10131d] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-pink-500/70 focus:ring-2 focus:ring-pink-500/10";

export function TextInput(props) {
  return <input {...props} className={`${inputClass} ${props.className || ""}`} />;
}

export function TextArea(props) {
  return <textarea {...props} className={`${inputClass} min-h-24 resize-y ${props.className || ""}`} />;
}

export function Select({ children, ...props }) {
  return <select {...props} className={`${inputClass} appearance-none pr-9 ${props.className || ""}`}>{children}</select>;
}

export function Toggle({ checked, onChange, label, description, disabled = false }) {
  return (
    <label className={`flex items-center justify-between gap-4 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
      <span>
        <span className="block text-sm font-medium text-slate-200">{label}</span>
        {description && <span className="mt-1 block text-xs text-slate-500">{description}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked)} disabled={disabled} />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-700 transition peer-checked:bg-pink-600 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition after:content-[''] peer-checked:after:translate-x-5" />
    </label>
  );
}

export function Modal({ open, onClose, title, description, children, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm" onClick={onClose} aria-label="Tutup dialog" />
      <div className={`relative max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-white/10 bg-[#191d2b] shadow-2xl ${wide ? "max-w-3xl" : "max-w-xl"}`}>
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#191d2b]/95 px-6 py-5 backdrop-blur">
          <div>
            <h2 className="text-lg font-bold text-white">{title}</h2>
            {description && <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white" aria-label="Tutup"><FiX size={19} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      {Icon && <div className="mb-4 rounded-2xl bg-white/[0.04] p-4 text-slate-500"><Icon size={28} /></div>}
      <h3 className="text-base font-semibold text-slate-200">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Memuat data..." }) {
  return <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500"><FiLoader className="animate-spin" /> {label}</div>;
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4500);
    return () => clearTimeout(timer);
  }, [toast, onClose]);
  if (!toast) return null;
  const error = toast.type === "error";
  return (
    <div className={`fixed bottom-5 right-5 z-[70] flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl ${error ? "border-red-400/30 bg-red-950/95 text-red-100" : "border-emerald-400/30 bg-emerald-950/95 text-emerald-100"}`}>
      {error ? <FiAlertCircle className="mt-0.5 shrink-0" size={18} /> : <FiCheckCircle className="mt-0.5 shrink-0" size={18} />}
      <span className="leading-relaxed">{toast.message}</span>
      <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100" aria-label="Tutup notifikasi"><FiX /></button>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-pink-400">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = "Cari..." }) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m21 21-4.35-4.35M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" /></svg>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={`${inputClass} pl-9`} />
    </div>
  );
}
