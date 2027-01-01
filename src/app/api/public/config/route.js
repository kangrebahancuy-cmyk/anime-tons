import { NextResponse } from "next/server";
import { getRuntimeOptions, resolveRuntimeContext, runtimeContextFromSearchParams } from "@/lib/runtime-api";
import { readState } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const context = runtimeContextFromSearchParams(new URL(request.url).searchParams);
    const [options, state] = await Promise.all([getRuntimeOptions(), readState()]);
    let selection = null;
    try {
      selection = await resolveRuntimeContext(context);
    } catch (error) {
      if (context.profileId || context.providerId) {
        return NextResponse.json({ error: error.message }, { status: 400, headers: { "Cache-Control": "no-store" } });
      }
    }
    const provider = selection?.provider || options.providers.find((item) => item.id === options.defaultProviderId) || null;
    const profile = options.profiles.find((item) => item.id === selection?.profile?.id) || null;
    return NextResponse.json({
      siteName: state.settings.siteName,
      activeProvider: provider,
      providers: options.providers,
      profiles: options.profiles,
      selectedProfile: profile,
      selectedEndpoint: profile ? { id: profile.endpointId, name: profile.endpointName, path: profile.endpointPath } : null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
