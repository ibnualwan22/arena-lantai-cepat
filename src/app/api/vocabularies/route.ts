import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { createVocabularies, listVocabularies } from "@/lib/db";

export const dynamic = "force-dynamic";

function normalizeArabicSimple(text: string): string {
  return String(text || "")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/\s+/g, " ")
    .trim();
}

function validatePatternFields(arabic: string, pattern: string, blank: string): string | null {
  if (!pattern && !blank) return null;
  if (!blank || pattern.split("___").length !== 2) {
    return "Pola Uslub harus memuat tepat satu ___ dan jawaban bagian kosong.";
  }
  if (normalizeArabicSimple(pattern.replace("___", blank)) !== normalizeArabicSimple(arabic)) {
    return "Pola dan jawaban bagian kosong harus membentuk teks Arab yang sama.";
  }
  return null;
}

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const chapterIdParam = searchParams.get("chapterId");
    const chapterId = chapterIdParam ? Number(chapterIdParam) : undefined;
    const vocabularies = await listVocabularies(
      chapterId && Number.isInteger(chapterId) ? chapterId : undefined
    );
    return NextResponse.json({ vocabularies });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat daftar materi" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const rawItems = Array.isArray(body?.items) ? body.items : [body];

    const validItems = [];
    for (const item of rawItems) {
      if (!item?.chapter_id || !item?.arabic?.trim() || !item?.meaning?.trim()) {
        return NextResponse.json(
          { error: "Setiap materi wajib memiliki bab, tulisan Arab, dan arti." },
          { status: 400 }
        );
      }
      const pattern = item.pattern ? String(item.pattern).trim() : "";
      const blank = item.blank ? String(item.blank).trim() : "";
      const patternErr = validatePatternFields(String(item.arabic), pattern, blank);
      if (patternErr) {
        return NextResponse.json({ error: patternErr }, { status: 400 });
      }
      validItems.push({
        chapter_id: Number(item.chapter_id),
        arabic: String(item.arabic),
        latin: item.latin ? String(item.latin) : "",
        meaning: String(item.meaning),
        tip: item.tip ? String(item.tip) : "",
        sub_group: item.sub_group ? String(item.sub_group) : "Umum",
        context: item.context ? String(item.context) : "",
        pattern,
        blank,
        explanation: item.explanation ? String(item.explanation) : "",
        alternatives: Array.isArray(item.alternatives)
          ? item.alternatives.map((a: unknown) => String(a || "").trim()).filter(Boolean)
          : [],
        is_active: item.is_active !== undefined ? Boolean(item.is_active) : true,
      });
    }

    const created = await createVocabularies(validItems);
    return NextResponse.json({ vocabularies: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menambahkan materi" },
      { status: 500 }
    );
  }
}
