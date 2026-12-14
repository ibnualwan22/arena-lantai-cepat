import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { createVocabularies, listChapters } from "@/lib/db";
import { parseExcelMateriBuffer } from "@/lib/excel-materi";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const chapterId = Number(formData.get("chapterId") || 0);
    const mode = String(formData.get("mode") || "preview");

    if (!chapterId || !Number.isInteger(chapterId)) {
      return NextResponse.json({ error: "Bab tujuan wajib dipilih." }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File Excel (.xlsx / .csv) wajib diunggah." }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: "File kosong." }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "Ukuran file maksimal 5 MB." }, { status: 400 });
    }

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".xlsx") && !lowerName.endsWith(".csv")) {
      return NextResponse.json(
        { error: "Format file harus .xlsx (Excel) atau .csv." },
        { status: 400 }
      );
    }

    const chapters = await listChapters();
    const targetChapter = chapters.find((c) => c.id === chapterId);
    if (!targetChapter) {
      return NextResponse.json({ error: "Bab tujuan tidak ditemukan." }, { status: 404 });
    }

    const arrayBuf = await file.arrayBuffer();
    const parsed = await parseExcelMateriBuffer(
      Buffer.from(arrayBuf),
      file.name,
      targetChapter.category
    );

    if (mode === "commit") {
      if (parsed.validRows.length === 0) {
        return NextResponse.json(
          { error: "Tidak ada baris valid yang dapat diimpor.", ...parsed },
          { status: 400 }
        );
      }

      const created = await createVocabularies(
        parsed.validRows.map((row) => ({
          chapter_id: targetChapter.id,
          arabic: row.arabic,
          meaning: row.meaning,
          context: row.context,
          pattern: row.pattern,
          blank: row.blank,
          explanation: row.explanation,
          tip: row.tip,
          alternatives: row.alternatives,
          is_active: row.is_active,
        }))
      );

      return NextResponse.json(
        {
          committed: true,
          importedCount: created.length,
          skippedCount: parsed.errors.length,
          errors: parsed.errors,
        },
        { status: 201 }
      );
    }

    return NextResponse.json({
      committed: false,
      category: targetChapter.category,
      chapterName: targetChapter.name,
      ...parsed,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membaca file Excel." },
      { status: 400 }
    );
  }
}
