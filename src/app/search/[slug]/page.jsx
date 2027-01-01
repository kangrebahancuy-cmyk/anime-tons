import AnimeCard from "@/app/components/AnimeCard";
import SearchInput from "@/app/components/SearchInput";
import Navigation from "@/app/components/Navigation";
import { fetchActiveList, runtimeContextFromSearchParams, runtimeQueryFromSearchParams } from "@/lib/runtime-api";

export const dynamic = "force-dynamic";

async function searchAnime(keyword, context) {
  if (!keyword) return [];
  try {
    const result = await fetchActiveList("search", { ...context, keyword, page: 1 });
    return result.items;
  } catch (error) {
    console.error("Gagal mengambil hasil pencarian:", error.message);
    return [];
  }
}

export default async function SearchPage({ params: paramsPromise, searchParams: searchParamsPromise }) {
  const [params, searchParams] = await Promise.all([paramsPromise, searchParamsPromise]);
  const keyword = decodeURIComponent(params.slug);
  const context = runtimeContextFromSearchParams(searchParams);
  const runtimeQuery = runtimeQueryFromSearchParams(searchParams);
  const searchResults = await searchAnime(keyword, context);
  return (
    <div className="min-h-screen bg-neutral-900 text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8"><Navigation /><SearchInput runtimeQuery={runtimeQuery} /><h1 className="text-3xl font-bold md:text-4xl">Hasil Pencarian untuk: <span className="text-pink-500">{keyword}</span></h1></div>
        {searchResults.length > 0 ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">{searchResults.map((anime) => <AnimeCard key={`${anime.slug}-${anime.title}`} slug={anime.slug} type={anime.type} title={anime.title} image={anime.poster || "https://placehold.co/400x600/171717/ef4444?text=No+Image"} episode={anime.episode} runtimeQuery={runtimeQuery} />)}</div> : <div className="py-16 text-center"><h2 className="text-2xl font-semibold text-neutral-400">Yah, tidak ketemu...</h2><p className="mt-3 text-sm text-neutral-500">Pastikan provider aktif memiliki endpoint pencarian yang benar.</p></div>}
      </div>
    </div>
  );
}
