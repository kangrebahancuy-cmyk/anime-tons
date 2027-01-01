import { NextResponse } from "next/server";
import { adminGuard, apiError, readJson } from "@/lib/admin/api-helpers";
import { deleteEntity, updateEntity } from "@/lib/admin/service";

export async function PATCH(request, { params }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const [{ collection, id }, body] = await Promise.all([params, readJson(request)]);
    if (!["providers", "endpoints", "profiles"].includes(collection)) {
      return NextResponse.json({ error: "Koleksi data tidak dikenal." }, { status: 404 });
    }
    const item = await updateEntity(collection, id, body);
    return NextResponse.json({ item });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request, { params }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { collection, id } = await params;
    if (!["providers", "endpoints", "profiles"].includes(collection)) {
      return NextResponse.json({ error: "Koleksi data tidak dikenal." }, { status: 404 });
    }
    const item = await deleteEntity(collection, id);
    return NextResponse.json({ item, message: "Data berhasil dihapus." });
  } catch (error) {
    return apiError(error);
  }
}
