export const dynamic = "force-dynamic";

import React from "react";
import Navigation from "../components/Navigation";
import AnimeListClient from "../components/AnimeListClient";
import { fetchActiveList, runtimeContextFromSearchParams, runtimeQueryFromSearchParams } from "@/lib/runtime-api";

async function getInitialAnime(letter, page, context) {
  try {
    const result = await fetchActiveList("list", { ...context, letter, page });
    return result.items;
  } catch (error) {
    console.error("Gagal mengambil data anime:", error.message);
    return [];
  }
}

export default async function Page({ searchParams: searchParamsPromise }) {
  const searchParams = await searchParamsPromise;
  const context = runtimeContextFromSearchParams(searchParams);
  const runtimeQuery = runtimeQueryFromSearchParams(searchParams);
  const initialLetter = "A";
  const initialAnimeData = await getInitialAnime(initialLetter, 1, context);
  return (
    <div className="min-h-screen p-4 text-white md:p-8">
      <Navigation />
      <h1 className="mb-8 text-center text-3xl font-bold text-pink-500">Daftar Semua Anime A - Z</h1>
      <AnimeListClient initialData={initialAnimeData} initialLetter={initialLetter} runtimeQuery={runtimeQuery} />
    </div>
  );
}
