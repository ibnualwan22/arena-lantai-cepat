import { NextResponse } from "next/server";
import { validateExternalCmsApiKey } from "@/lib/auth";
import { listChapters, listPrograms, listVocabularies } from "@/lib/db";
import {
  listWebIlalData,
  listWebKalamThemes,
  listWebNadzomChapters,
  listWebQiroahTexts,
  listWebShorofChapters,
} from "@/lib/web-materi-db";

export const dynamic = "force-dynamic";

// Endpoint pusat untuk Web Game Mufrodatuna (siakad.markazarabiyah.site/game).
// Dijaga header x-api-key (CMS_API_KEY).
// Mengembalikan seluruh program aktif (enable_web = true), bab (mufrodat/tabirot/uslub),
// item materi, serta modul khusus per program (qiroah, nadzom, shorof, ilal).
export async function GET(req: Request) {
  if (!validateExternalCmsApiKey(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [programs, chapters, vocabs, qiroahTexts, nadzomChapters, shorofChapters, ilalData, kalamThemes] =
      await Promise.all([
        listPrograms(),
        listChapters(),
        listVocabularies(),
        listWebQiroahTexts(),
        listWebNadzomChapters(),
        listWebShorofChapters(),
        listWebIlalData(),
        listWebKalamThemes(),
      ]);

    const activePrograms = programs.filter((p) => p.is_active && p.enable_web);
    const activeProgIds = new Set(activePrograms.map((p) => p.id));

    const activeChapters = chapters.filter((c) => c.is_active && activeProgIds.has(c.program_id));
    const activeChapIds = new Set(activeChapters.map((c) => c.id));

    const activeItems = vocabs
      .filter((v) => v.is_active && activeChapIds.has(v.chapter_id))
      .map((v) => ({
        id: v.id,
        chapter_id: v.chapter_id,
        arab: v.arabic,
        meaning: v.meaning,
        latin: v.latin || "",
        tip: v.tip || "",
        context: v.context || "",
        pattern: v.pattern || "",
        blank: v.blank || "",
        explanation: v.explanation || v.tip || "",
        alternatives: Array.isArray(v.alternatives) ? v.alternatives : [],
      }));

    return NextResponse.json(
      {
        version: new Date().toISOString(),
        programs: activePrograms.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          description: p.description,
          color: p.color,
          sort_order: p.sort_order,
          siakad_program_id: p.siakad_program_id,
          siakad_program_name: p.siakad_program_name,
          akbarnas_bulan: p.akbarnas_bulan,
          web_game_config: p.web_game_config,
        })),
        chapters: activeChapters.map((c) => ({
          id: c.id,
          program_id: c.program_id,
          chapter_number: c.chapter_number,
          category: c.category,
          title: c.name,
          description: c.description,
          color: c.color,
          sort_order: c.sort_order,
        })),
        items: activeItems,
        qiroah: qiroahTexts.filter((t) => activeProgIds.has(t.program_id)),
        nadzom: nadzomChapters.filter((c) => activeProgIds.has(c.program_id)),
        shorof: shorofChapters.filter((c) => activeProgIds.has(c.program_id)),
        ilal: {
          groups: ilalData.groups.filter((g) => activeProgIds.has(g.program_id)),
          rules: ilalData.rules.filter((r) => activeProgIds.has(r.program_id)),
        },
        kalam: kalamThemes.filter((t) => activeProgIds.has(t.program_id) && t.is_active),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat bundle Mufrodatuna" },
      { status: 500 }
    );
  }
}
