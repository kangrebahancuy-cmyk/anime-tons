import AnimeCompleted from "@/app/components/AnimeCompleted";
import AnimeOngoing from "@/app/components/AnimeOngoing";
import Header from "@/app/components/Header";
import HeroSection from "@/app/components/HeroSection";
import ProfileSwitcher from "@/app/components/ProfileSwitcher";
import React from "react";
import Link from "next/link";
import Navbar from "./components/Navbar";
import { AuthUserSession } from "./libs/auth-libs";
import { fetchActiveList, getAnimeDetail, getRuntimeOptions, resolveRuntimeContext, runtimeContextFromSearchParams, runtimeQueryFromSearchParams } from "@/lib/runtime-api";

export const dynamic = "force-dynamic";

function ApiWarningMessage({ sectionTitle }) {
  return <div className="px-4 py-8 text-center"><p className="text-lg font-semibold text-yellow-500">Gagal Memuat Data {sectionTitle}</p><p className="mt-2 text-sm text-neutral-400">Provider API mungkin sedang offline atau endpoint belum dikonfigurasi.</p></div>;
}

function AnimeListSkeleton() {
  return <div className="mx-4 my-12 grid grid-cols-2 gap-4 md:mx-24 md:grid-cols-4 md:gap-6 lg:grid-cols-5">{[...Array(5)].map((_, i) => <div key={i} className="aspect-[2/3] w-full animate-pulse rounded-lg bg-neutral-800" />)}</div>;
}

export default async function Home({ searchParams: searchParamsPromise }) {
  const [user, searchParams] = await Promise.all([AuthUserSession(), searchParamsPromise]);
  const runtimeOptions = await getRuntimeOptions();
  let requestedContext = runtimeContextFromSearchParams(searchParams);
  let selection;
  let selectionError = null;
  try {
    selection = await resolveRuntimeContext(requestedContext);
  } catch (error) {
    // An invalid shared link should not take the whole home page down. Fall
    // back to the admin default and explain why the request was not applied.
    selectionError = error.message;
    requestedContext = {};
    selection = await resolveRuntimeContext({});
  }
  const runtimeQuery = runtimeQueryFromSearchParams(requestedContext);
  const [ongoingResult, completedResult, profileDetailResult] = await Promise.allSettled([
    fetchActiveList("ongoing", { ...requestedContext, page: 1 }),
    fetchActiveList("completed", { ...requestedContext, page: 1 }),
    selection.profile ? getAnimeDetail(selection.profile.slug, requestedContext) : Promise.resolve(null),
  ]);
  const animeOngoing = ongoingResult.status === "fulfilled" ? ongoingResult.value.items : [];
  const animeComplete = completedResult.status === "fulfilled" ? completedResult.value.items : [];
  const profileDetail = profileDetailResult.status === "fulfilled" ? profileDetailResult.value : null;
  const selectedProfile = runtimeOptions.profiles.find((profile) => profile.id === selection.profile?.id);
  const defaultProvider = runtimeOptions.providers.find((provider) => provider.id === runtimeOptions.defaultProviderId);
  const currentValue = selection.profile ? `profile:${selection.profile.id}` : requestedContext.providerId ? `provider:${selection.provider.id}` : "default";
  const currentEndpointPath = selectedProfile?.endpointPath || (ongoingResult.status === "fulfilled" ? ongoingResult.value.endpoint?.path : completedResult.status === "fulfilled" ? completedResult.value.endpoint?.path : "");

  return (
    <>
      <Navbar user={user} />
      <ProfileSwitcher
        profiles={runtimeOptions.profiles}
        providers={runtimeOptions.providers}
        currentValue={currentValue}
        defaultProviderName={defaultProvider?.name || "Default"}
        currentProviderName={selection.provider.name}
        currentEndpointPath={currentEndpointPath}
      />
      {selectionError && <p className="mx-4 mb-4 rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 md:mx-24">{selectionError} Beranda memakai konfigurasi default.</p>}
      {selection.profile && (
        <section className="mx-4 mb-6 flex flex-col gap-4 rounded-2xl border border-pink-500/20 bg-pink-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between md:mx-24">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-pink-400">Profil terpilih</p>
            <h2 className="mt-1 text-lg font-semibold text-white">{profileDetail?.title || selection.profile.title}</h2>
            <p className="mt-1 text-xs text-neutral-400">{selection.provider.name}{selectedProfile?.endpointPath ? ` · ${selectedProfile.endpointPath}` : ""}</p>
            {profileDetailResult.status === "rejected" && <p className="mt-2 text-xs text-amber-300">Detail profil tidak dapat dimuat; daftar tetap memakai provider terpilih.</p>}
          </div>
          <Link href={`/detail/${selection.profile.slug}${runtimeQuery}`} className="shrink-0 rounded-full bg-pink-500 px-5 py-2 text-center text-sm font-semibold text-white transition hover:bg-pink-600">Buka detail profil</Link>
        </section>
      )}
      <HeroSection runtimeQuery={runtimeQuery} providerName={selection.provider.name} profileTitle={selection.profile?.title} />
      <Header title="Anime OnGoing" />
      {ongoingResult.status === "rejected" ? <ApiWarningMessage sectionTitle="OnGoing" /> : <AnimeOngoing api={animeOngoing} runtimeQuery={runtimeQuery} />}
      <React.Suspense fallback={<AnimeListSkeleton />}>
        <Header title="Anime Completed" />
        {completedResult.status === "rejected" ? <ApiWarningMessage sectionTitle="Completed" /> : <AnimeCompleted api={animeComplete} runtimeQuery={runtimeQuery} />}
      </React.Suspense>
    </>
  );
}
