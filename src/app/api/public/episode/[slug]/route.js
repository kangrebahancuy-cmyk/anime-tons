import { NextResponse } from "next/server";
import { getActiveEpisode } from "@/lib/runtime-api";

export const dynamic = "force-dynamic";

async function episodeResponse(request, params) {
  try {
    const { slug } = await params;
    const providerId = new URL(request.url).searchParams.get("provider") || undefined;
    const episode = await getActiveEpisode(slug, providerId);
    return NextResponse.json(episode, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Episode tidak dapat dimuat." }, { status: 502 });
  }
}

export async function GET(request, { params }) {
  return episodeResponse(request, params);
}

export async function HEAD(request, { params }) {
  try {
    const { slug } = await params;
    const providerId = new URL(request.url).searchParams.get("provider") || undefined;
    await getActiveEpisode(slug, providerId);
    return new Response(null, { status: 200 });
  } catch (error) {
    return new Response(null, { status: 502 });
  }
}
