import { NextResponse } from "next/server";
import { fetchActiveList, runtimeContextFromSearchParams } from "@/lib/runtime-api";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await fetchActiveList("list", {
      ...runtimeContextFromSearchParams(searchParams),
      letter: searchParams.get("letter") || "A",
      page: Number(searchParams.get("page") || 1),
    });
    return NextResponse.json({ animes: result.items, provider: result.provider.name, providerId: result.provider.id, resolvedCapability: result.resolvedCapability, profileId: result.profile?.id || null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Daftar anime tidak dapat dimuat.", animes: [] }, { status: 502 });
  }
}
