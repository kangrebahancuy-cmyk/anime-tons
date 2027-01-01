import { NextResponse } from "next/server";
import { adminGuard, apiError } from "@/lib/admin/api-helpers";
import { readState } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const state = await readState();
    return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error);
  }
}
