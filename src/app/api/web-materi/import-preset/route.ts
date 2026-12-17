import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireCmsAdmin } from "@/lib/auth";
import {
  saveWebIlalGroup,
  saveWebIlalRule,
  saveWebKalamTheme,
  saveWebNadzomChapter,
  saveWebNadzomVerse,
  saveWebQiroahText,
  saveWebShorofChapter,
  saveWebShorofMauzun,
} from "@/lib/web-materi-db";

export const dynamic = "force-dynamic";

const KALAM_PRESETS = [
  {
    title: "Di Pasar",
    title_arab: "فِي السُّوقِ",
    description: "Berlatih tawar-menawar dan membeli kebutuhan sehari-hari di pasar.",
    role_ai: "Penjual ramah di pasar tradisional",
    role_santri: "Pembeli yang mencari buah, makanan, atau perlengkapan",
    level: "pemula" as const,
    target_vocab: "بِكَمْ هَذَا؟، أُرِيدُ، رَخِيصٌ، غَالٍ، شُكْرًا",
    custom_instruction: "",
    sort_order: 1,
  },
  {
    title: "Perkenalan Santri Baru",
    title_arab: "التَّعَارُفُ",
    description: "Saling mengenal nama, asal daerah, hobi, dan alasan belajar bahasa Arab.",
    role_ai: "Teman sekamar baru di asrama ma'had",
    role_santri: "Santri baru yang baru tiba di Markaz Arabiyah",
    level: "pemula" as const,
    target_vocab: "مَا اسْمُكَ؟، مِنْ أَيْنَ أَنْتَ؟، هِوَايَتِي، تَشَرَّفْتُ بِمَعْرِفَتِكَ",
    custom_instruction: "",
    sort_order: 2,
  },
  {
    title: "Di Kelas & Perpustakaan",
    title_arab: "فِي الْفَصْلِ",
    description: "Percakapan seputar jadwal pelajaran, meminjam buku, dan tugas kelas.",
    role_ai: "Ustadz atau teman sekelas yang membantu",
    role_santri: "Santri yang menanyakan pelajaran dan meminjam buku",
    level: "pemula" as const,
    target_vocab: "كِتَابٌ، دَفْتَرٌ، مَتَى الدَّرْسُ؟، هَلْ يَسْمَحُ لِي؟",
    custom_instruction: "",
    sort_order: 3,
  },
  {
    title: "Di Klinik Kesehatan",
    title_arab: "فِي الْعِيَادَةِ",
    description: "Menjelaskan keluhan sakit ringan dan memahami nasihat dokter.",
    role_ai: "Dokter klinik ma'had yang ramah",
    role_santri: "Santri yang sedang kurang enak badan dan periksa",
    level: "menengah" as const,
    target_vocab: "أَشْعُرُ بِـ، صُدَاعٌ، حُمَّى، دَوَاءٌ، الرَّاحَةُ",
    custom_instruction: "",
    sort_order: 4,
  },
];

const QIROAH_SAMPLE = {
  judul: "Fathul Qarib — Fardhu Wudhu (Contoh Bawaan)",
  bab: "Fathul Qarib — Kitab Thaharah",
  urutan: 1,
  teks: "فُرُوضُ الْوُضُوءِ سِتَّةُ أَشْيَاءَ: أَحَدُهَا النِّيَّةُ، وَالثَّانِي غَسْلُ الْوَجْهِ، وَالثَّالِثُ غَسْلُ الْيَدَيْنِ مَعَ الْمِرْفَقَيْنِ.",
  spans: [
    {
      start: 0,
      end: 7,
      jenis: "irob" as const,
      nilai: "rafa' (mubtada')",
      catatan: "Mubtada' marfu' dengan dhammah dhahirah.",
      detektif_salah: "nashab (maf'ul bih)",
      detektif_koreksi: "Kata ini berada di awal jumlah ismiyyah sebagai mubtada' sehingga dibaca rafa'.",
      notes: [{ urutan: 0, judul: "I‘rob", isi: "Mubtada' marfu' dengan dhammah dhahirah." }],
    },
    {
      start: 8,
      end: 17,
      jenis: "irob" as const,
      nilai: "jar (mudhaf ilaih)",
      catatan: "Mudhaf ilaih majrur dengan kasrah.",
      detektif_salah: "rafa' (fa'il)",
      detektif_koreksi: "Disandarkan kepada kata sebelumnya sehingga berstatus mudhaf ilaih (jar).",
      notes: [{ urutan: 0, judul: "I‘rob", isi: "Mudhaf ilaih majrur dengan kasrah." }],
    },
  ],
  relations: [],
  reading_targets: [
    { start: 0, end: 7, expected: "u" as const, note: "Mubtada' marfu' (dhammah)", position: 0 },
    { start: 8, end: 17, expected: "i" as const, note: "Mudhaf ilaih majrur (kasrah)", position: 1 },
  ],
};

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const programId = Number(body?.programId || 0);
    const mod = String(body?.module || "");
    if (!programId) {
      return NextResponse.json({ error: "programId wajib diisi" }, { status: 400 });
    }

    if (mod === "qiroah") {
      await saveWebQiroahText({ program_id: programId, ...QIROAH_SAMPLE });
      return NextResponse.json({ imported: 1, message: "Contoh Fathul Qarib berhasil disalin ke program ini." });
    }

    if (mod === "kalam") {
      for (const t of KALAM_PRESETS) {
        await saveWebKalamTheme({ program_id: programId, ...t });
      }
      return NextResponse.json({
        imported: KALAM_PRESETS.length,
        message: `Berhasil mengimpor ${KALAM_PRESETS.length} tema Kalam bawaan.`,
      });
    }

    const presetPath = path.join(process.cwd(), "src", "data", "preset-imrithi-tasrif-ilal.json");
    if (!fs.existsSync(presetPath)) {
      return NextResponse.json({ error: "File preset materi tidak ditemukan." }, { status: 404 });
    }
    const raw = JSON.parse(fs.readFileSync(presetPath, "utf8"));

    if (mod === "nadzom") {
      let count = 0;
      const chapters = raw?.imrithi?.chapters || [];
      for (let ci = 0; ci < chapters.length; ci++) {
        const ch = chapters[ci];
        const cid = `p${programId}-${ch.id}`;
        await saveWebNadzomChapter({ id: cid, program_id: programId, title: ch.title, position: ci });
        for (const v of ch.verses || []) {
          await saveWebNadzomVerse({
            id: `p${programId}-${v.id}`,
            chapter_id: cid,
            number: v.number,
            arabic: v.arabic,
            translation: v.translation || "",
            lines: v.lines,
          });
          count++;
        }
      }
      return NextResponse.json({ imported: count, message: `Berhasil mengimpor ${chapters.length} bab (${count} bait) Nadzom Imrithi.` });
    }

    if (mod === "shorof") {
      let count = 0;
      const chapters = raw?.tasrif?.chapters || [];
      for (const ch of chapters) {
        const cid = `p${programId}-${ch.id}`;
        await saveWebShorofChapter({
          id: cid,
          program_id: programId,
          number: ch.number,
          title: ch.title,
          pattern: ch.pattern || "",
          representative: ch.representative || "",
          source: ch.source || "",
          shighat: ch.shighat || [],
          columnHeaders: ch.columnHeaders || ch.shighat || [],
        });
        const mauzuns = ch.mauzuns || [];
        for (let mi = 0; mi < mauzuns.length; mi++) {
          const m = mauzuns[mi];
          await saveWebShorofMauzun({
            id: `p${programId}-${m.id}`,
            chapter_id: cid,
            title: m.title,
            base: m.base || "",
            forms: m.forms || {},
            position: mi,
          });
          count++;
        }
      }
      return NextResponse.json({ imported: count, message: `Berhasil mengimpor ${chapters.length} bab (${count} mauzun) Shorof Tasrif.` });
    }

    if (mod === "ilal") {
      const groups = raw?.ilal?.groups || [];
      const rules = raw?.ilal?.rules || [];
      const groupIdMap = new Map<string, string>();
      for (let gi = 0; gi < groups.length; gi++) {
        const g = groups[gi];
        const gid = `p${programId}-${g.id}`;
        groupIdMap.set(g.id, gid);
        await saveWebIlalGroup({
          id: gid,
          program_id: programId,
          title: g.title,
          range: g.range || "",
          description: g.description || "",
          position: gi,
        });
      }
      let count = 0;
      for (const r of rules) {
        const gid = groupIdMap.get(r.group) || `p${programId}-${r.group}`;
        await saveWebIlalRule({
          program_id: programId,
          rule_number: Number(r.id || count + 1),
          group_id: gid,
          title: r.title,
          summary: r.summary || "",
          condition: r.condition || "",
          change: r.change || "",
          outcome: r.outcome || "",
          process: r.process || [],
          diagram: r.diagram || {},
          notes: r.notes || [],
          sourcePages: r.sourcePages || [],
          simulation: r.simulation || {},
        });
        count++;
      }
      return NextResponse.json({ imported: count, message: `Berhasil mengimpor ${groups.length} grup (${count} kaidah) I'lal.` });
    }

    return NextResponse.json({ error: "Modul preset tidak dikenali" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengimpor paket bawaan" },
      { status: 500 }
    );
  }
}
