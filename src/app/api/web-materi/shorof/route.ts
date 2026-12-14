import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import {
  deleteWebShorofChapter,
  deleteWebShorofMauzun,
  listWebShorofChapters,
  saveWebShorofChapter,
  saveWebShorofMauzun,
} from "@/lib/web-materi-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const pid = Number(new URL(req.url).searchParams.get("programId") || 0) || undefined;
    const chapters = await listWebShorofChapters(pid);
    return NextResponse.json({ chapters });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal memuat Shorof" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    if (body?.kind === "chapter") {
      const chapter = await saveWebShorofChapter({
        id: body.id,
        program_id: Number(body.program_id),
        number: Number(body.number || 1),
        title: body.title,
        pattern: body.pattern,
        representative: body.representative,
        source: body.source,
        shighat: body.shighat,
        columnHeaders: body.columnHeaders,
      });
      return NextResponse.json({ chapter });
    }
    const mauzun = await saveWebShorofMauzun({
      id: body.id,
      chapter_id: String(body.chapter_id),
      title: body.title,
      base: body.base,
      forms: body.forms,
      position: body.position,
    });
    return NextResponse.json({ mauzun });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan Shorof" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const kind = searchParams.get("kind") || "mauzun";
    const id = searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    const deleted = kind === "chapter" ? await deleteWebShorofChapter(id) : await deleteWebShorofMauzun(id);
    if (!deleted) return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menghapus Shorof" }, { status: 500 });
  }
}
