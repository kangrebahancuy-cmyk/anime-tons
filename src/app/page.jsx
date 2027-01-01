import AnimeCompleted from "@/app/components/AnimeCompleted";
import AnimeOngoing from "@/app/components/AnimeOngoing";
import Header from "@/app/components/Header";
import HeroSection from "@/app/components/HeroSection";
import React from "react";
import Navbar from "./components/Navbar";
import { AuthUserSession } from "./libs/auth-libs";
import { fetchActiveList } from "@/lib/runtime-api";

export const dynamic = "force-dynamic";

function ApiWarningMessage({ sectionTitle }) {
  return <div className="px-4 py-8 text-center"><p className="text-lg font-semibold text-yellow-500">Gagal Memuat Data {sectionTitle}</p><p className="mt-2 text-sm text-neutral-400">Provider API mungkin sedang offline atau endpoint belum dikonfigurasi.</p></div>;
}

function AnimeListSkeleton() {
  return <div className="mx-4 my-12 grid grid-cols-2 gap-4 md:mx-24 md:grid-cols-4 md:gap-6 lg:grid-cols-5">{[...Array(5)].map((_, i) => <div key={i} className="aspect-[2/3] w-full animate-pulse rounded-lg bg-neutral-800" />)}</div>;
}

export default async function Home() {
  const user = await AuthUserSession();
  const [ongoingResult, completedResult] = await Promise.allSettled([
    fetchActiveList("ongoing", { page: 1 }),
    fetchActiveList("completed", { page: 1 }),
  ]);
  const animeOngoing = ongoingResult.status === "fulfilled" ? ongoingResult.value.items : [];
  const animeComplete = completedResult.status === "fulfilled" ? completedResult.value.items : [];

  return (
    <>
      <Navbar user={user} />
      <HeroSection />
      <Header title="Anime OnGoing" />
      {ongoingResult.status === "rejected" ? <ApiWarningMessage sectionTitle="OnGoing" /> : <AnimeOngoing api={animeOngoing} />}
      <React.Suspense fallback={<AnimeListSkeleton />}>
        <Header title="Anime Completed" />
        {completedResult.status === "rejected" ? <ApiWarningMessage sectionTitle="Completed" /> : <AnimeCompleted api={animeComplete} />}
      </React.Suspense>
    </>
  );
}
