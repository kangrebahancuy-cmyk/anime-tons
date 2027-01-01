import { NextResponse } from "next/server";
import { adminGuard, apiError, readJson } from "@/lib/admin/api-helpers";
import { updateSettings } from "@/lib/admin/service";

export async function PATCH(request) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const body = await readJson(request);
    const settings = await updateSettings(body);
    return NextResponse.json({ settings });
  } catch (error) {
    return apiError(error);
  }
}
