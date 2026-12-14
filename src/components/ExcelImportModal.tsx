"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from "lucide-react";
import type { ChapterCategory } from "@/lib/types";

interface PreviewRow {
  rowNumber: number;
  arabic: string;
  meaning: string;
  context: string;
  pattern: string;
  blank: string;
  explanation: string;
  is_active: boolean;
}

interface RowError {
  rowNumber: number;
  message: string;
  rawArabic?: string;
  rawMeaning?: string;
}

interface PreviewResponse {
  totalRows: number;
  validRows: PreviewRow[];
  errors: RowError[];
}

interface Props {
  open: boolean;
  onClose: () => void;
  chapterId: number;
  chapterName: string;
  category: ChapterCategory;
  onImported: (count: number) => void;
}

const CATEGORY_LABEL: Record<ChapterCategory, string> = {
  mufrodat: "Mufrodat",
  tabirot: "Ta’birot",
  uslub: "Uslub",
};

export default function ExcelImportModal({
  open,
  onClose,
  chapterId,
  chapterName,
  category,
  onImported,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!open) return null;

  const reset = () => {
    setSelectedFile(null);
    setPreview(null);
    setErrorMsg("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileChange = async (file: File | null) => {
    setErrorMsg("");
    setPreview(null);
    setSelectedFile(file);
    if (!file) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("chapterId", String(chapterId));
      fd.append("mode", "preview");

      const res = await fetch("/api/vocabularies/import-excel", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memvalidasi file Excel.");
        return;
      }
      setPreview({
        totalRows: data.totalRows ?? 0,
        validRows: data.validRows ?? [],
        errors: data.errors ?? [],
      });
    } catch {
      setErrorMsg("Gagal mengirim file ke server.");
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!selectedFile || !preview || preview.validRows.length === 0) return;
    setCommitting(true);
    setErrorMsg("");
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("chapterId", String(chapterId));
      fd.append("mode", "commit");

      const res = await fetch("/api/vocabularies/import-excel", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengimpor materi.");
        return;
      }
      const count = Number(data.importedCount || 0);
      reset();
      onImported(count);
      onClose();
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan ke database.");
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-700 p-6 max-h-[90vh] flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Import Excel — {CATEGORY_LABEL[category]}
              </h3>
              <p className="text-xs text-slate-400">
                Target Bab: <strong className="text-slate-200">{chapterName}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Download Template */}
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-white">1. Unduh Template Excel ({CATEGORY_LABEL[category]})</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Sudah dilengkapi kolom khusus {CATEGORY_LABEL[category]}, baris contoh, dan sheet Panduan.
            </p>
          </div>
          <a
            href={`/api/templates/excel?category=${category}`}
            download
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/30 text-amber-200 text-xs font-bold"
          >
            <Download className="w-4 h-4" />
            <span>Download Template .xlsx</span>
          </a>
        </div>

        {/* Step 2: Upload file */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0] || null;
            void handleFileChange(f);
          }}
          className="rounded-xl border-2 border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-950/60 p-5 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={(e) => void handleFileChange(e.target.files?.[0] || null)}
          />
          <Upload className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-200">
            {selectedFile ? selectedFile.name : "2. Tarik file Excel (.xlsx / .csv) ke sini atau klik tombol di bawah"}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Maksimal 5 MB · Validasi otomatis sebelum disimpan</p>
          <div className="mt-3 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loading || committing}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
            >
              {loading ? "Membaca & memvalidasi…" : selectedFile ? "Ganti File" : "Pilih File Excel"}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 3: Preview & Validation Results */}
        {preview && (
          <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 font-semibold">
                Total baris: {preview.totalRows}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Siap diimpor: {preview.validRows.length}
              </span>
              {preview.errors.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 font-bold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Dilewati (error): {preview.errors.length}
                </span>
              )}
            </div>

            {preview.errors.length > 0 && (
              <div className="rounded-xl bg-rose-950/40 border border-rose-500/30 p-3 max-h-28 overflow-y-auto space-y-1">
                {preview.errors.map((err, i) => (
                  <p key={i} className="text-[11px] text-rose-200">
                    <strong>Baris {err.rowNumber}:</strong> {err.message}
                    {err.rawArabic ? ` (${err.rawArabic})` : ""}
                  </p>
                ))}
              </div>
            )}

            {preview.validRows.length > 0 && (
              <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-slate-800 bg-slate-950/60">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-3 w-12">Baris</th>
                      <th className="py-2 px-3">Arab</th>
                      <th className="py-2 px-3">Arti</th>
                      {category === "tabirot" && <th className="py-2 px-3">Konteks</th>}
                      {category === "uslub" && (
                        <>
                          <th className="py-2 px-3">Pola</th>
                          <th className="py-2 px-3">Jawaban</th>
                        </>
                      )}
                      <th className="py-2 px-3">Penjelasan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {preview.validRows.slice(0, 100).map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="py-2 px-3 text-slate-500">{r.rowNumber}</td>
                        <td
                          dir="rtl"
                          lang="ar"
                          className="py-2 px-3 text-base font-bold text-amber-200 font-[var(--font-noto-arabic)]"
                        >
                          {r.arabic}
                        </td>
                        <td className="py-2 px-3 text-white">{r.meaning}</td>
                        {category === "tabirot" && (
                          <td className="py-2 px-3 text-sky-300/90 max-w-[200px] truncate">
                            {r.context || "—"}
                          </td>
                        )}
                        {category === "uslub" && (
                          <>
                            <td dir="rtl" lang="ar" className="py-2 px-3 text-emerald-300">
                              {r.pattern || "—"}
                            </td>
                            <td dir="rtl" lang="ar" className="py-2 px-3 text-emerald-200 font-bold">
                              {r.blank || "—"}
                            </td>
                          </>
                        )}
                        <td className="py-2 px-3 text-slate-400 max-w-[160px] truncate">
                          {r.explanation || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.validRows.length > 100 && (
                  <p className="text-[11px] text-slate-400 text-center py-2">
                    Menampilkan 100 baris pertama dari {preview.validRows.length} baris valid.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!preview || preview.validRows.length === 0 || committing}
            onClick={() => void handleCommit()}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold"
          >
            {committing
              ? "Menyimpan…"
              : `Import ${preview?.validRows.length ?? 0} Materi Valid`}
          </button>
        </div>
      </div>
    </div>
  );
}
