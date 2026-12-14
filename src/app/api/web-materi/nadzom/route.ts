import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import {
  deleteWebNadzomChapter,
  deleteWebNadzomVerse,
  listWebNadzomChapters,
  saveWebNadzomChapter,
  saveWebNadzomVerse,
} from "@/lib/web-materi-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const pid = Number(new URL(req.url).searchParams.get("programId") || 0) || undefined;
    const chapters = await listWebNadzomChapters(pid);
    return NextResponse.json({ chapters });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal memuat Nadzom" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    if (body?.kind === "chapter") {
      const chapter = await saveWebNadzomChapter({
        id: body.id,
        program_id: Number(body.program_id),
        title: body.title,
        position: body.position,
      });
      return NextResponse.json({ chapter });
    }
    const verse = await saveWebNadzomVerse({
      id: body.id,
      chapter_id: String(body.chapter_id),
      number: Number(body.number),
      arabic: body.arabic,
      translation: body.translation,
      lines: body.lines,
    });
    return NextResponse.json({ verse });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan Nadzom" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const kind = searchParams.get("kind") || "verse";
    const id = searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    const deleted = kind === "chapter" ? await deleteWebNadzomChapter(id) : await deleteWebNadzomVerse(id);
    if (!deleted) return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menghapus Nadzom" }, { status: 500 });
  }
}
