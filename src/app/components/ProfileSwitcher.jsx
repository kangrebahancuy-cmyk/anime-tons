"use client";

import React, { useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiChevronDown, FiRepeat } from "react-icons/fi";

export default function ProfileSwitcher({
  profiles = [],
  providers = [],
  currentValue = "default",
  defaultProviderName = "Default",
  currentProviderName = "",
  currentEndpointPath = "",
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const changeProfile = (event) => {
    const value = event.target.value;
    startTransition(() => {
      if (value === "default") router.push("/", { scroll: false });
      else if (value.startsWith("profile:")) router.push(`/?profile=${encodeURIComponent(value.slice(8))}`, { scroll: false });
      else if (value.startsWith("provider:")) router.push(`/?provider=${encodeURIComponent(value.slice(9))}`, { scroll: false });
    });
  };

  return (
    <div className="mx-4 mb-6 rounded-2xl border border-white/[0.08] bg-[#252736]/80 p-4 md:mx-24">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-500/10 text-pink-400"><FiRepeat size={19} /></span>
          <div>
            <p className="text-sm font-semibold text-white">Change Profile</p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500">Pilih profil untuk memakai provider dan endpoint yang dikonfigurasi admin.</p>
          </div>
        </div>
        <div className="w-full lg:max-w-md">
          <div className="relative">
            <select
              aria-label="Change Profile"
              value={currentValue}
              onChange={changeProfile}
              disabled={isPending}
              className="w-full appearance-none rounded-xl border border-white/10 bg-[#1A1A29] px-4 py-3 pr-10 text-sm text-white outline-none transition focus:border-pink-500 disabled:opacity-60"
            >
              <option value="default">Default — {defaultProviderName}</option>
              {profiles.length > 0 && (
                <optgroup label="Profil anime">
                  {profiles.map((profile) => <option key={profile.id} value={`profile:${profile.id}`}>{profile.title} — {profile.providerName}</option>)}
                </optgroup>
              )}
              {providers.length > 0 && (
                <optgroup label="Provider saja">
                  {providers.map((provider) => <option key={provider.id} value={`provider:${provider.id}`}>{provider.name}</option>)}
                </optgroup>
              )}
            </select>
            <FiChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          </div>
          <div className="mt-2 min-h-4 text-xs text-neutral-400" aria-live="polite">
            {isPending ? "Memuat provider dan endpoint..." : currentProviderName ? <><span className="text-neutral-300">Aktif: {currentProviderName}</span>{currentEndpointPath && <span className="ml-2 font-mono text-[11px] text-pink-400">{currentEndpointPath}</span>}</> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
