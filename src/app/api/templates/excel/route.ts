import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { buildExcelTemplateBuffer, getExcelTemplateMeta } from "@/lib/excel-materi";
import type { ChapterCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const rawCat = new URL(req.url).searchParams.get("category") || "mufrodat";
    const category: ChapterCategory =
      rawCat === "tabirot" || rawCat === "uslub" ? rawCat : "mufrodat";
    const meta = getExcelTemplateMeta(category);
    const buf = await buildExcelTemplateBuffer(category);

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${meta.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat template Excel" },
      { status: 500 }
    );
  }
}
