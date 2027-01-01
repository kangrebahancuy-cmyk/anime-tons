import { NextResponse } from "next/server";
import { fetchActiveList } from "@/lib/runtime-api";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await fetchActiveList("list", {
      letter: searchParams.get("letter") || "A",
      page: Number(searchParams.get("page") || 1),
    });
    return NextResponse.json({ animes: result.items, provider: result.provider.name }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Daftar anime tidak dapat dimuat.", animes: [] }, { status: 502 });
  }
}
