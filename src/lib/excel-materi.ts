import ExcelJS from "exceljs";
import type { ChapterCategory } from "./types";

export interface ParsedExcelRow {
  rowNumber: number;
  arabic: string;
  meaning: string;
  context: string;
  pattern: string;
  blank: string;
  explanation: string;
  tip: string;
  alternatives: string[];
  is_active: boolean;
}

export interface ExcelRowError {
  rowNumber: number;
  message: string;
  rawArabic?: string;
  rawMeaning?: string;
}

export interface ExcelParseResult {
  totalRows: number;
  validRows: ParsedExcelRow[];
  errors: ExcelRowError[];
}

function normalizeArabicSimple(text: string): string {
  return String(text || "")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/\s+/g, " ")
    .trim();
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((r) => r.text || "").join("").trim();
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
    if ("result" in value && value.result !== undefined && value.result !== null) {
      return String(value.result).trim();
    }
  }
  return String(value).trim();
}

function parseBoolCell(raw: string): boolean {
  const v = raw.trim().toLowerCase();
  if (!v) return true;
  if (["0", "false", "tidak", "no", "nonaktif", "off", "n"].includes(v)) return false;
  return true;
}

interface TemplateConfig {
  filename: string;
  sheetTitle: string;
  headerBg: string;
  columns: { header: string; key: string; width: number; rtl?: boolean }[];
  samples: Record<string, string>[];
  guide: [string, string][];
}

const TEMPLATE_CONFIGS: Record<ChapterCategory, TemplateConfig> = {
  mufrodat: {
    filename: "template-mufrodat.xlsx",
    sheetTitle: "Data Mufrodat",
    headerBg: "FF10B981",
    columns: [
      { header: "Arab", key: "arabic", width: 26, rtl: true },
      { header: "Arti", key: "meaning", width: 28 },
      { header: "Penjelasan / Tip", key: "explanation", width: 36 },
      { header: "Alternatif Susun Kata (pisahkan ;)", key: "alternatives", width: 32, rtl: true },
      { header: "Aktif (ya/tidak)", key: "is_active", width: 16 },
    ],
    samples: [
      {
        arabic: "كِتَابٌ",
        meaning: "buku",
        explanation: "Jamaknya كُتُبٌ",
        alternatives: "",
        is_active: "ya",
      },
      {
        arabic: "قَلَمٌ",
        meaning: "pena",
        explanation: "Jamaknya أَقْلَامٌ",
        alternatives: "",
        is_active: "ya",
      },
      {
        arabic: "سَبُّورَةٌ",
        meaning: "papan tulis",
        explanation: "Benda di dalam kelas",
        alternatives: "",
        is_active: "ya",
      },
    ],
    guide: [
      ["Arab (WAJIB)", "Tulis kata Arab berharakat lengkap. Dipakai bersama di Game Roblox & Web Mufrodatuna."],
      ["Arti (WAJIB)", "Arti bahasa Indonesia singkat dan jelas."],
      ["Penjelasan / Tip (Opsional)", "Catatan singkat yang muncul setelah santri menjawab (misal bentuk jamak atau contoh)."],
      ["Alternatif Susun Kata (Opsional)", "Variasi urutan kata Arab yang juga dianggap benar pada mode Susun Kata, pisahkan dengan tanda titik koma (;)."],
      ["Aktif (Opsional)", "Isi 'ya' atau kosongkan untuk aktif, isi 'tidak' untuk menyembunyikan sementara."],
      ["Catatan Penting", "Hapus atau timpa baris contoh di Sheet 1 sebelum import agar contoh tidak ikut masuk."],
    ],
  },
  tabirot: {
    filename: "template-tabirot.xlsx",
    sheetTitle: "Data Tabirot",
    headerBg: "FFF59E0B",
    columns: [
      { header: "Arab", key: "arabic", width: 30, rtl: true },
      { header: "Arti", key: "meaning", width: 28 },
      { header: "Konteks Percakapan", key: "context", width: 46 },
      { header: "Penjelasan / Tip", key: "explanation", width: 34 },
      { header: "Alternatif Susun Kata (pisahkan ;)", key: "alternatives", width: 32, rtl: true },
      { header: "Aktif (ya/tidak)", key: "is_active", width: 16 },
    ],
    samples: [
      {
        arabic: "صَبَاحُ الْخَيْرِ",
        meaning: "selamat pagi",
        context: "Kamu bertemu teman pada pagi hari. Bagaimana kamu menyapanya?",
        explanation: "Dijawab dengan صَبَاحُ النُّورِ",
        alternatives: "",
        is_active: "ya",
      },
      {
        arabic: "هَلْ تَسْمَحُ لِي بِالدُّخُولِ؟",
        meaning: "bolehkah saya masuk?",
        context: "Kamu berada di depan kelas dan ingin meminta izin masuk kepada ustadz.",
        explanation: "Ungkapan sopan meminta izin masuk",
        alternatives: "",
        is_active: "ya",
      },
    ],
    guide: [
      ["Arab (WAJIB)", "Tulis ungkapan Arab berharakat. Dipakai bersama di Game Roblox & Web Mufrodatuna."],
      ["Arti (WAJIB)", "Terjemahan ungkapan dalam bahasa Indonesia."],
      ["Konteks Percakapan (Disarankan)", "Cerita situasi singkat agar mode 'Sambung Percakapan' di Mufrodatuna bisa dimainkan."],
      ["Penjelasan / Tip (Opsional)", "Penjelasan tambahan atau balasan percakapan."],
      ["Alternatif Susun Kata (Opsional)", "Variasi susunan kata Arab yang tetap dianggap benar, pisahkan dengan tanda titik koma (;)."],
      ["Aktif (Opsional)", "Isi 'ya' atau kosongkan untuk aktif, isi 'tidak' untuk nonaktif."],
    ],
  },
  uslub: {
    filename: "template-uslub.xlsx",
    sheetTitle: "Data Uslub",
    headerBg: "FF8B5CF6",
    columns: [
      { header: "Kalimat Arab Utuh", key: "arabic", width: 30, rtl: true },
      { header: "Arti", key: "meaning", width: 28 },
      { header: "Pola (pakai ___)", key: "pattern", width: 26, rtl: true },
      { header: "Jawaban Kosong", key: "blank", width: 22, rtl: true },
      { header: "Penjelasan / Tip", key: "explanation", width: 34 },
      { header: "Alternatif Susun Kata (pisahkan ;)", key: "alternatives", width: 30, rtl: true },
      { header: "Aktif (ya/tidak)", key: "is_active", width: 16 },
    ],
    samples: [
      {
        arabic: "أُرِيدُ كِتَابًا",
        meaning: "saya ingin sebuah buku",
        pattern: "أُرِيدُ ___",
        blank: "كِتَابًا",
        explanation: "Kata setelah أُرِيدُ dibaca manshub (fathatain).",
        alternatives: "",
        is_active: "ya",
      },
      {
        arabic: "أَيْنَ الْمَسْجِدُ؟",
        meaning: "di mana masjid itu?",
        pattern: "أَيْنَ ___؟",
        blank: "الْمَسْجِدُ",
        explanation: "Gunakan أَيْنَ untuk menanyakan tempat.",
        alternatives: "",
        is_active: "ya",
      },
    ],
    guide: [
      ["Kalimat Arab Utuh (WAJIB)", "Kalimat Arab lengkap berharakat (khusus Web Mufrodatuna, tidak dikirim ke Roblox)."],
      ["Arti (WAJIB)", "Arti kalimat lengkap dalam bahasa Indonesia."],
      ["Pola (pakai ___) (WAJIB untuk Lengkapi Pola)", "Harus berisi tepat satu tanda tiga garis bawah (___) sebagai bagian yang dirumpangkan."],
      ["Jawaban Kosong (WAJIB untuk Lengkapi Pola)", "Kata yang mengisi ___. Jika ___ diganti dengan Jawaban Kosong, hasilnya harus sama dengan Kalimat Arab Utuh."],
      ["Penjelasan / Tip (Opsional)", "Penjelasan pola kalimat / kaidah singkat setelah menjawab."],
      ["Alternatif Susun Kata (Opsional)", "Urutan kata alternatif yang diterima di Susun Kata, pisahkan dengan tanda titik koma (;)."],
      ["Aktif (Opsional)", "Isi 'ya' atau kosongkan untuk aktif, isi 'tidak' untuk nonaktif."],
    ],
  },
};

export function getExcelTemplateMeta(category: ChapterCategory) {
  return TEMPLATE_CONFIGS[category];
}

export async function buildExcelTemplateBuffer(category: ChapterCategory): Promise<Buffer> {
  const cfg = TEMPLATE_CONFIGS[category];
  const wb = new ExcelJS.Workbook();
  wb.creator = "Markaz Arabiyah CMS";
  wb.created = new Date();

  const sheet = wb.addWorksheet(cfg.sheetTitle, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = cfg.columns.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width,
  }));

  // Style header row
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: cfg.headerBg },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      bottom: { style: "medium", color: { argb: "FF1E293B" } },
    };
  });

  // Add sample rows
  for (const sample of cfg.samples) {
    const row = sheet.addRow(sample);
    row.height = 26;
    cfg.columns.forEach((col, idx) => {
      const cell = row.getCell(idx + 1);
      cell.alignment = {
        vertical: "middle",
        horizontal: col.rtl ? "right" : "left",
        wrapText: true,
      };
      if (col.rtl) {
        cell.font = { name: "Arial", size: 14 };
      } else {
        cell.font = { size: 11 };
      }
    });
  }

  // Guide sheet
  const guideSheet = wb.addWorksheet("Panduan");
  guideSheet.columns = [
    { header: "Kolom", key: "col", width: 36 },
    { header: "Keterangan", key: "desc", width: 78 },
  ];
  const gh = guideSheet.getRow(1);
  gh.height = 26;
  gh.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF334155" } };
    cell.alignment = { vertical: "middle", horizontal: "left" };
  });
  for (const [col, desc] of cfg.guide) {
    const r = guideSheet.addRow({ col, desc });
    r.height = 24;
    r.getCell(1).font = { bold: true, size: 11 };
    r.getCell(2).alignment = { vertical: "middle", wrapText: true };
  }

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

type FieldName =
  | "arabic"
  | "meaning"
  | "context"
  | "pattern"
  | "blank"
  | "explanation"
  | "alternatives"
  | "is_active";

function mapHeaderToField(rawHeader: string): FieldName | null {
  const h = rawHeader.toLowerCase().replace(/[^a-z0-9_]+/g, " ").trim();
  if (!h) return null;
  if (
    h === "arab" ||
    h === "arabic" ||
    h.includes("kalimat arab") ||
    h.includes("teks arab") ||
    h.includes("mufrodat") ||
    h.includes("ungkapan")
  ) {
    return "arabic";
  }
  if (h === "arti" || h === "meaning" || h === "makna" || h.includes("terjemah") || h.includes("indonesia")) {
    return "meaning";
  }
  if (h.includes("konteks") || h.includes("context") || h.includes("situasi") || h.includes("percakapan")) {
    return "context";
  }
  if (h.includes("pola") || h === "pattern") {
    return "pattern";
  }
  if (h.includes("jawaban kosong") || h.includes("isian") || h === "blank" || h.includes("bagian kosong")) {
    return "blank";
  }
  if (h.includes("penjelasan") || h.includes("tip") || h.includes("catatan") || h === "explanation") {
    return "explanation";
  }
  if (h.includes("alternatif") || h.includes("variasi") || h === "alternatives") {
    return "alternatives";
  }
  if (h.includes("aktif") || h === "active" || h === "is_active" || h === "status") {
    return "is_active";
  }
  return null;
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === "," || ch === ";") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}

export async function parseExcelMateriBuffer(
  buffer: Buffer,
  fileName: string,
  category: ChapterCategory
): Promise<ExcelParseResult> {
  const isCsv = fileName.toLowerCase().endsWith(".csv");
  const rawMatrix: { rowNumber: number; cells: string[] }[] = [];

  if (isCsv) {
    const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const lines = parseCsvLines(text);
    lines.forEach((cells, idx) => {
      rawMatrix.push({ rowNumber: idx + 1, cells });
    });
  } else {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);
    const sheet = wb.worksheets[0];
    if (!sheet) {
      throw new Error("File Excel tidak memiliki sheet data.");
    }
    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      const cells: string[] = [];
      const maxCol = Math.max(row.cellCount, 10);
      for (let c = 1; c <= maxCol; c++) {
        cells.push(cellToString(row.getCell(c).value));
      }
      rawMatrix.push({ rowNumber, cells });
    });
  }

  if (rawMatrix.length < 2) {
    throw new Error("File kosong atau hanya berisi baris header tanpa data.");
  }

  // Detect header row (first non-empty row)
  const headerEntry = rawMatrix[0];
  const colIndexMap: Partial<Record<FieldName, number>> = {};
  headerEntry.cells.forEach((cellText, idx) => {
    const mapped = mapHeaderToField(cellText);
    if (mapped && colIndexMap[mapped] === undefined) {
      colIndexMap[mapped] = idx;
    }
  });

  if (colIndexMap.arabic === undefined || colIndexMap.meaning === undefined) {
    throw new Error(
      "Header kolom tidak dikenali. Pastikan menggunakan template Excel yang disediakan (minimal kolom 'Arab' dan 'Arti')."
    );
  }

  const validRows: ParsedExcelRow[] = [];
  const errors: ExcelRowError[] = [];
  let totalRows = 0;

  for (let i = 1; i < rawMatrix.length; i++) {
    const { rowNumber, cells } = rawMatrix[i];
    const hasAnyValue = cells.some((v) => v.trim().length > 0);
    if (!hasAnyValue) continue;
    totalRows++;

    const get = (field: FieldName): string => {
      const idx = colIndexMap[field];
      return idx !== undefined ? (cells[idx] || "").trim() : "";
    };

    const arabic = get("arabic");
    const meaning = get("meaning");
    const context = category === "tabirot" ? get("context") : "";
    const pattern = category === "uslub" ? get("pattern") : "";
    const blank = category === "uslub" ? get("blank") : "";
    const explanation = get("explanation");
    const alternativesRaw = get("alternatives");
    const alternatives = alternativesRaw
      ? alternativesRaw
          .split(/[;\n]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10)
      : [];
    const is_active = parseBoolCell(get("is_active"));

    if (!arabic || !meaning) {
      errors.push({
        rowNumber,
        message: "Kolom Arab dan Arti wajib diisi.",
        rawArabic: arabic,
        rawMeaning: meaning,
      });
      continue;
    }

    if (!/[\u0621-\u064A]/.test(arabic)) {
      errors.push({
        rowNumber,
        message: "Kolom Arab harus memuat huruf Arab.",
        rawArabic: arabic,
        rawMeaning: meaning,
      });
      continue;
    }

    if (category === "uslub" && (pattern || blank)) {
      if (!blank || pattern.split("___").length !== 2) {
        errors.push({
          rowNumber,
          message: "Pola Uslub harus memuat tepat satu tanda ___ dan Jawaban Kosong.",
          rawArabic: arabic,
          rawMeaning: meaning,
        });
        continue;
      }
      if (normalizeArabicSimple(pattern.replace("___", blank)) !== normalizeArabicSimple(arabic)) {
        errors.push({
          rowNumber,
          message: "Pola dan Jawaban Kosong tidak membentuk Kalimat Arab Utuh yang sama.",
          rawArabic: arabic,
          rawMeaning: meaning,
        });
        continue;
      }
    }

    validRows.push({
      rowNumber,
      arabic,
      meaning,
      context,
      pattern,
      blank,
      explanation,
      tip: explanation,
      alternatives,
      is_active,
    });
  }

  return { totalRows, validRows, errors };
}
