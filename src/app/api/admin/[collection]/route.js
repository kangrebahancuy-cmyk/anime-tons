import { NextResponse } from "next/server";
import { adminGuard, apiError, readJson } from "@/lib/admin/api-helpers";
import { readState } from "@/lib/admin/store";
import { createEntity } from "@/lib/admin/service";

export async function GET(_request, { params }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { collection } = await params;
    if (!["providers", "endpoints", "profiles"].includes(collection)) {
      return NextResponse.json({ error: "Koleksi data tidak dikenal." }, { status: 404 });
    }
    const state = await readState();
    return NextResponse.json({ items: state[collection] });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request, { params }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { collection } = await params;
    if (!["providers", "endpoints", "profiles"].includes(collection)) {
      return NextResponse.json({ error: "Koleksi data tidak dikenal." }, { status: 404 });
    }
    const body = await readJson(request);
    const item = await createEntity(collection, body);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
