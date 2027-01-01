import { NextResponse } from "next/server";
import { readState } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await readState();
    const provider = state.providers.find((item) => item.id === state.settings.activeProviderId);
    return NextResponse.json({
      siteName: state.settings.siteName,
      activeProvider: provider ? { id: provider.id, name: provider.name, baseUrl: provider.baseUrl } : null,
      profiles: state.profiles.filter((profile) => profile.status === "published").map((profile) => ({ slug: profile.slug, title: profile.title, providerId: profile.providerId })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
