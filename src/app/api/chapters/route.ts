import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { createChapter, listChapters } from "@/lib/db";
import type { ChapterCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const progParam = searchParams.get("programId");
    const catParam = searchParams.get("category");
    const progId = progParam ? Number(progParam) : undefined;
    const category: ChapterCategory | undefined =
      catParam === "mufrodat" || catParam === "tabirot" || catParam === "uslub"
        ? catParam
        : undefined;
    const chapters = await listChapters(
      progId && Number.isInteger(progId) ? progId : undefined,
      category
    );
    return NextResponse.json({ chapters });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat daftar bab" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json({ error: "Nama bab wajib diisi" }, { status: 400 });
    }
    const category: ChapterCategory =
      body.category === "tabirot" || body.category === "uslub" ? body.category : "mufrodat";
    const chapter = await createChapter({
      program_id: body.program_id ? Number(body.program_id) : undefined,
      chapter_number: body.chapter_number !== undefined ? Number(body.chapter_number) : undefined,
      category,
      name: body.name,
      description: body.description,
      color: body.color,
      slug: body.slug,
      sort_order: body.sort_order,
      is_active: body.is_active,
    });
    return NextResponse.json({ chapter }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat bab" },
      { status: 500 }
    );
  }
}
