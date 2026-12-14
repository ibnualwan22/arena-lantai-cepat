import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { deleteWebQiroahText, listWebQiroahTexts, saveWebQiroahText } from "@/lib/web-materi-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const pid = Number(new URL(req.url).searchParams.get("programId") || 0) || undefined;
    const texts = await listWebQiroahTexts(pid);
    return NextResponse.json({ texts });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal memuat Qiroah" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    if (!body?.program_id) return NextResponse.json({ error: "program_id wajib diisi" }, { status: 400 });
    const text = await saveWebQiroahText({
      id: body.id ? Number(body.id) : undefined,
      program_id: Number(body.program_id),
      judul: body.judul,
      teks: body.teks,
      bab: body.bab,
      urutan: body.urutan,
      spans: body.spans,
      relations: body.relations,
      reading_targets: body.reading_targets,
    });
    return NextResponse.json({ text });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan Qiroah" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const id = Number(new URL(req.url).searchParams.get("id") || 0);
    if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    const deleted = await deleteWebQiroahText(id);
    if (!deleted) return NextResponse.json({ error: "Teks tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menghapus Qiroah" }, { status: 500 });
  }
}
