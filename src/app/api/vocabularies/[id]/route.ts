import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { deleteVocabulary, notifyMufrodatunaCacheInvalidate, updateVocabulary } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "ID materi tidak valid" }, { status: 400 });
    }
    const body = await req.json();
    const updated = await updateVocabulary(numericId, body);
    if (!updated) {
      return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ vocabulary: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengubah materi" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "ID materi tidak valid" }, { status: 400 });
    }
    const deleted = await deleteVocabulary(numericId);
    if (!deleted) {
      return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
    }
    void notifyMufrodatunaCacheInvalidate();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus materi" },
      { status: 500 }
    );
  }
}
