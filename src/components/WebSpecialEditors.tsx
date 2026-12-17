"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Edit3, Plus, Save, Trash2 } from "lucide-react";
import type {
  KalamLevel,
  WebIlalGroup,
  WebIlalRule,
  WebKalamTheme,
  WebNadzomChapter,
  WebQiroahSpan,
  WebQiroahText,
  WebShorofChapter,
} from "@/lib/types";

interface Props {
  programId: number;
  moduleTab: "qiroah" | "kalam" | "nadzom" | "shorof" | "ilal";
  onToast: (msg: string, type?: "ok" | "err") => void;
}

export default function WebSpecialEditors({ programId, moduleTab, onToast }: Props) {
  const [importing, setImporting] = useState(false);

  // Qiroah state
  const [qiroahTexts, setQiroahTexts] = useState<WebQiroahText[]>([]);
  const [selectedQiroahId, setSelectedQiroahId] = useState<number | null>(null);
  const [qForm, setQForm] = useState({
    id: undefined as number | undefined,
    judul: "",
    bab: "Materi",
    urutan: 0,
    teks: "",
    spansJson: "[]",
    readingTargetsJson: "[]",
  });

  // Kalam state
  const [kalamThemes, setKalamThemes] = useState<WebKalamTheme[]>([]);
  const [selectedKalamId, setSelectedKalamId] = useState<number | null>(null);
  const [kForm, setKForm] = useState({
    id: undefined as number | undefined,
    title: "",
    title_arab: "",
    description: "",
    role_ai: "",
    role_santri: "",
    level: "pemula" as KalamLevel,
    target_vocab: "",
    custom_instruction: "",
    sort_order: 1,
    is_active: true,
  });

  // Nadzom state
  const [nadzomChapters, setNadzomChapters] = useState<WebNadzomChapter[]>([]);
  const [selectedNadzomChapId, setSelectedNadzomChapId] = useState<string>("");
  const [newNadzomTitle, setNewNadzomTitle] = useState("");
  const [vForm, setVForm] = useState({ id: "", number: 1, arabic: "", translation: "" });

  // Shorof state
  const [shorofChapters, setShorofChapters] = useState<WebShorofChapter[]>([]);
  const [selectedShorofChapId, setSelectedShorofChapId] = useState<string>("");
  const [newShorofTitle, setNewShorofTitle] = useState("");
  const [newShorofPattern, setNewShorofPattern] = useState("فَعَلَ - يَفْعُلُ");
  const [mForm, setMForm] = useState<{ id: string; title: string; base: string; forms: Record<string, string> }>({
    id: "",
    title: "",
    base: "",
    forms: {},
  });

  // Ilal state
  const [ilalGroups, setIlalGroups] = useState<WebIlalGroup[]>([]);
  const [ilalRules, setIlalRules] = useState<WebIlalRule[]>([]);
  const [newIlalGroupTitle, setNewIlalGroupTitle] = useState("");
  const [rForm, setRForm] = useState({
    id: undefined as number | undefined,
    group_id: "",
    rule_number: 1,
    title: "",
    summary: "",
    condition: "",
    change: "",
    outcome: "",
    processText: "qalb",
    simulationJson: "{}",
  });

  const loadModule = useCallback(async () => {
    try {
      if (moduleTab === "qiroah") {
        const res = await fetch(`/api/web-materi/qiroah?programId=${programId}`);
        const data = await res.json();
        const texts: WebQiroahText[] = data.texts || [];
        setQiroahTexts(texts);
        if (texts.length > 0 && !selectedQiroahId) {
          const first = texts[0];
          setSelectedQiroahId(first.id);
          setQForm({
            id: first.id,
            judul: first.judul,
            bab: first.bab,
            urutan: first.urutan,
            teks: first.teks,
            spansJson: JSON.stringify(first.spans || [], null, 2),
            readingTargetsJson: JSON.stringify(first.reading_targets || [], null, 2),
          });
        }
      } else if (moduleTab === "kalam") {
        const res = await fetch(`/api/web-materi/kalam?programId=${programId}`);
        const data = await res.json();
        const themes: WebKalamTheme[] = data.themes || [];
        setKalamThemes(themes);
        if (themes.length > 0 && !selectedKalamId) {
          const first = themes[0];
          setSelectedKalamId(first.id);
          setKForm({
            id: first.id,
            title: first.title,
            title_arab: first.title_arab,
            description: first.description,
            role_ai: first.role_ai,
            role_santri: first.role_santri,
            level: first.level,
            target_vocab: first.target_vocab,
            custom_instruction: first.custom_instruction,
            sort_order: first.sort_order,
            is_active: first.is_active,
          });
        }
      } else if (moduleTab === "nadzom") {
        const res = await fetch(`/api/web-materi/nadzom?programId=${programId}`);
        const data = await res.json();
        const chaps: WebNadzomChapter[] = data.chapters || [];
        setNadzomChapters(chaps);
        setSelectedNadzomChapId((prev) =>
          prev && chaps.some((c) => c.id === prev) ? prev : chaps[0]?.id || ""
        );
      } else if (moduleTab === "shorof") {
        const res = await fetch(`/api/web-materi/shorof?programId=${programId}`);
        const data = await res.json();
        const chaps: WebShorofChapter[] = data.chapters || [];
        setShorofChapters(chaps);
        setSelectedShorofChapId((prev) =>
          prev && chaps.some((c) => c.id === prev) ? prev : chaps[0]?.id || ""
        );
      } else if (moduleTab === "ilal") {
        const res = await fetch(`/api/web-materi/ilal?programId=${programId}`);
        const data = await res.json();
        const groups: WebIlalGroup[] = data.groups || [];
        const rules: WebIlalRule[] = data.rules || [];
        setIlalGroups(groups);
        setIlalRules(rules);
        if (groups[0] && !rForm.group_id) {
          setRForm((f) => ({ ...f, group_id: groups[0].id }));
        }
      }
    } catch {
      onToast(`Gagal memuat materi ${moduleTab}`, "err");
    }
  }, [moduleTab, programId, onToast, selectedQiroahId, selectedKalamId, rForm.group_id]);

  useEffect(() => {
    setSelectedQiroahId(null);
    setSelectedKalamId(null);
    setSelectedNadzomChapId("");
    setSelectedShorofChapId("");
    void loadModule();
  }, [programId, moduleTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleImportPreset = async () => {
    setImporting(true);
    try {
      const res = await fetch("/api/web-materi/import-preset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId, module: moduleTab }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "Gagal mengimpor paket bawaan", "err");
        return;
      }
      onToast(data.message || "Paket bawaan berhasil diimpor");
      await loadModule();
    } finally {
      setImporting(false);
    }
  };

  // ==================== QIROAH UI ====================
  if (moduleTab === "qiroah") {
    const saveQiroah = async (e: React.FormEvent) => {
      e.preventDefault();
      let spans: WebQiroahSpan[] = [];
      let readingTargets = [];
      try {
        spans = JSON.parse(qForm.spansJson || "[]");
        readingTargets = JSON.parse(qForm.readingTargetsJson || "[]");
      } catch {
        onToast("Format JSON Spans atau Target Bacaan tidak valid", "err");
        return;
      }
      const res = await fetch("/api/web-materi/qiroah", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: qForm.id,
          program_id: programId,
          judul: qForm.judul,
          bab: qForm.bab,
          urutan: Number(qForm.urutan) || 0,
          teks: qForm.teks,
          spans,
          reading_targets: readingTargets,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "Gagal menyimpan Qiroah", "err");
        return;
      }
      onToast("Teks Qiroah tersimpan");
      setSelectedQiroahId(data.text.id);
      setQForm((f) => ({ ...f, id: data.text.id }));
      await loadModule();
    };

    const deleteQiroah = async (id: number) => {
      if (!confirm("Hapus teks Qiroah ini?")) return;
      await fetch(`/api/web-materi/qiroah?id=${id}`, { method: "DELETE" });
      onToast("Teks Qiroah dihapus");
      setSelectedQiroahId(null);
      setQForm({ id: undefined, judul: "", bab: "Materi", urutan: 0, teks: "", spansJson: "[]", readingTargetsJson: "[]" });
      await loadModule();
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            Kelola teks bacaan kitab, anotasi span (shigot/kalimat/i‘rob/detektif), dan target harakat bacaan untuk program ini.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleImportPreset}
              disabled={importing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-semibold hover:bg-amber-500/30"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{importing ? "Mengimpor…" : "Import Contoh Fathul Qarib"}</span>
            </button>
            <button
              onClick={() => {
                setSelectedQiroahId(null);
                setQForm({ id: undefined, judul: "", bab: "Materi", urutan: qiroahTexts.length + 1, teks: "", spansJson: "[]", readingTargetsJson: "[]" });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Teks Baru</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2">
            {qiroahTexts.map((t) => (
              <div
                key={t.id}
                onClick={() => {
                  setSelectedQiroahId(t.id);
                  setQForm({
                    id: t.id,
                    judul: t.judul,
                    bab: t.bab,
                    urutan: t.urutan,
                    teks: t.teks,
                    spansJson: JSON.stringify(t.spans || [], null, 2),
                    readingTargetsJson: JSON.stringify(t.reading_targets || [], null, 2),
                  });
                }}
                className={`cursor-pointer p-3 rounded-xl border ${
                  selectedQiroahId === t.id
                    ? "bg-slate-800 border-emerald-500/60"
                    : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-emerald-400 font-semibold">{t.bab}</p>
                    <p className="text-xs font-bold text-white truncate">{t.judul}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {t.spans.length} span · {t.reading_targets.length} target baca
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteQiroah(t.id);
                    }}
                    className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {qiroahTexts.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada teks Qiroah. Klik &quot;Teks Baru&quot; atau &quot;Import Contoh Fathul Qarib&quot;.
              </p>
            )}
          </div>

          <form onSubmit={saveQiroah} className="lg:col-span-8 rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">Judul Bacaan</label>
                <input
                  required
                  value={qForm.judul}
                  onChange={(e) => setQForm((f) => ({ ...f, judul: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Bab / Kitab</label>
                <input
                  value={qForm.bab}
                  onChange={(e) => setQForm((f) => ({ ...f, bab: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Teks Arab</label>
              <textarea
                required
                rows={4}
                dir="rtl"
                lang="ar"
                value={qForm.teks}
                onChange={(e) => setQForm((f) => ({ ...f, teks: e.target.value }))}
                className="w-full p-3 rounded-lg bg-slate-900 border border-slate-700 text-lg text-amber-200 font-[var(--font-noto-arabic)]"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Anotasi Spans (JSON: start, end, jenis, nilai, catatan, detektif_salah, detektif_koreksi)
                </label>
                <textarea
                  rows={6}
                  value={qForm.spansJson}
                  onChange={(e) => setQForm((f) => ({ ...f, spansJson: e.target.value }))}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-emerald-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Target Bacaan / Tasykil (JSON: start, end, expected a/i/u, note, position)
                </label>
                <textarea
                  rows={6}
                  value={qForm.readingTargetsJson}
                  onChange={(e) => setQForm((f) => ({ ...f, readingTargetsJson: e.target.value }))}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-sky-200"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Teks Qiroah</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ==================== KALAM UI ====================
  if (moduleTab === "kalam") {
    const saveKalam = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/web-materi/kalam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...kForm, program_id: programId }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "Gagal menyimpan tema Kalam", "err");
        return;
      }
      onToast("Tema Kalam tersimpan");
      setSelectedKalamId(data.theme.id);
      setKForm((f) => ({ ...f, id: data.theme.id }));
      await loadModule();
    };

    const deleteKalam = async (id: number) => {
      if (!confirm("Hapus tema Kalam ini?")) return;
      await fetch(`/api/web-materi/kalam?id=${id}`, { method: "DELETE" });
      onToast("Tema Kalam dihapus");
      setSelectedKalamId(null);
      setKForm({
        id: undefined,
        title: "",
        title_arab: "",
        description: "",
        role_ai: "",
        role_santri: "",
        level: "pemula",
        target_vocab: "",
        custom_instruction: "",
        sort_order: kalamThemes.length + 1,
        is_active: true,
      });
      await loadModule();
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            Kelola tema Roleplay Muhadatsah AI per program. Obrolan Bebas &amp; Mode Koreksi otomatis tersedia saat mapel Kalam diaktifkan.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleImportPreset}
              disabled={importing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-semibold hover:bg-amber-500/30"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{importing ? "Mengimpor…" : "Import 4 Tema Bawaan"}</span>
            </button>
            <button
              onClick={() => {
                setSelectedKalamId(null);
                setKForm({
                  id: undefined,
                  title: "",
                  title_arab: "",
                  description: "",
                  role_ai: "",
                  role_santri: "",
                  level: "pemula",
                  target_vocab: "",
                  custom_instruction: "",
                  sort_order: kalamThemes.length + 1,
                  is_active: true,
                });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tema Baru</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2">
            {kalamThemes.map((t) => (
              <div
                key={t.id}
                onClick={() => {
                  setSelectedKalamId(t.id);
                  setKForm({
                    id: t.id,
                    title: t.title,
                    title_arab: t.title_arab,
                    description: t.description,
                    role_ai: t.role_ai,
                    role_santri: t.role_santri,
                    level: t.level,
                    target_vocab: t.target_vocab,
                    custom_instruction: t.custom_instruction,
                    sort_order: t.sort_order,
                    is_active: t.is_active,
                  });
                }}
                className={`cursor-pointer p-3 rounded-xl border ${
                  selectedKalamId === t.id
                    ? "bg-slate-800 border-emerald-500/60"
                    : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold uppercase">
                        {t.level}
                      </span>
                      {!t.is_active && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                          Nonaktif
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-white truncate mt-1">{t.title}</p>
                    {t.title_arab && (
                      <p dir="rtl" lang="ar" className="text-sm text-amber-200 font-[var(--font-noto-arabic)]">
                        {t.title_arab}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteKalam(t.id);
                    }}
                    className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {kalamThemes.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada tema Kalam. Klik &quot;Tema Baru&quot; atau &quot;Import 4 Tema Bawaan&quot;.
              </p>
            )}
          </div>

          <form onSubmit={saveKalam} className="lg:col-span-8 rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Judul Tema (Indonesia)</label>
                <input
                  required
                  value={kForm.title}
                  onChange={(e) => setKForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Di Pasar / Di Kantin"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Judul Arab (opsional)</label>
                <input
                  dir="rtl"
                  lang="ar"
                  value={kForm.title_arab}
                  onChange={(e) => setKForm((f) => ({ ...f, title_arab: e.target.value }))}
                  placeholder="فِي السُّوقِ"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-base text-amber-200 font-[var(--font-noto-arabic)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Deskripsi Singkat untuk Santri</label>
              <input
                value={kForm.description}
                onChange={(e) => setKForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Berlatih tawar-menawar dan membeli kebutuhan sehari-hari."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-emerald-300 mb-1">Peran Tutor AI</label>
                <input
                  required
                  value={kForm.role_ai}
                  onChange={(e) => setKForm((f) => ({ ...f, role_ai: e.target.value }))}
                  placeholder="Contoh: Penjual ramah di pasar tradisional"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-emerald-500/30 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-300 mb-1">Peran Santri</label>
                <input
                  required
                  value={kForm.role_santri}
                  onChange={(e) => setKForm((f) => ({ ...f, role_santri: e.target.value }))}
                  placeholder="Contoh: Pembeli yang mencari buah dan sayur"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-emerald-500/30 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Level Bahasa</label>
                <select
                  value={kForm.level}
                  onChange={(e) => setKForm((f) => ({ ...f, level: e.target.value as KalamLevel }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="pemula">Pemula (kalimat sangat sederhana)</option>
                  <option value="menengah">Menengah (kalimat natural fusha)</option>
                  <option value="lanjutan">Lanjutan (diskusi &amp; idiom)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Urutan</label>
                <input
                  type="number"
                  min={0}
                  value={kForm.sort_order}
                  onChange={(e) => setKForm((f) => ({ ...f, sort_order: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={kForm.is_active}
                  onChange={(e) => setKForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                <span>Aktif tampil ke santri</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Target Kosakata / Ta’birot yang Dipancing AI (opsional)
              </label>
              <input
                dir="rtl"
                lang="ar"
                value={kForm.target_vocab}
                onChange={(e) => setKForm((f) => ({ ...f, target_vocab: e.target.value }))}
                placeholder="بِكَمْ هَذَا؟، أُرِيدُ، شُكْرًا"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-amber-200 font-[var(--font-noto-arabic)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Instruksi Tambahan untuk AI (opsional)
              </label>
              <textarea
                rows={2}
                value={kForm.custom_instruction}
                onChange={(e) => setKForm((f) => ({ ...f, custom_instruction: e.target.value }))}
                placeholder="Contoh: Fokus latih angka 1-10 saat menanyakan harga."
                className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Tema Kalam</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ==================== NADZOM UI ====================
  if (moduleTab === "nadzom") {
    const activeChap = nadzomChapters.find((c) => c.id === selectedNadzomChapId) || null;
    const addChapter = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newNadzomTitle.trim()) return;
      const res = await fetch("/api/web-materi/nadzom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "chapter",
          program_id: programId,
          title: newNadzomTitle.trim(),
          position: nadzomChapters.length,
        }),
      });
      if (res.ok) {
        setNewNadzomTitle("");
        onToast("Bab Nadzom ditambahkan");
        await loadModule();
      }
    };

    const saveVerse = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeChap) return;
      const res = await fetch("/api/web-materi/nadzom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "verse",
          id: vForm.id || undefined,
          chapter_id: activeChap.id,
          number: Number(vForm.number) || 1,
          arabic: vForm.arabic,
          translation: vForm.translation,
        }),
      });
      if (!res.ok) {
        onToast("Gagal menyimpan bait", "err");
        return;
      }
      setVForm({ id: "", number: (activeChap.verses.length || 0) + 2, arabic: "", translation: "" });
      onToast("Bait Nadzom tersimpan");
      await loadModule();
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            Kelola bab &amp; bait Nadzom khusus program ini (pisahkan syathr 1 &amp; 2 dengan baris baru atau <code>/</code>).
          </p>
          <button
            onClick={handleImportPreset}
            disabled={importing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-semibold hover:bg-amber-500/30"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{importing ? "Mengimpor…" : "Import Paket Nadzom Imrithi"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2">
            <form onSubmit={addChapter} className="flex gap-2">
              <input
                value={newNadzomTitle}
                onChange={(e) => setNewNadzomTitle(e.target.value)}
                placeholder="Judul bab baru…"
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <button className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
                + Bab
              </button>
            </form>
            <div className="space-y-1.5 max-h-[52vh] overflow-y-auto">
              {nadzomChapters.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedNadzomChapId(c.id)}
                  className={`cursor-pointer p-2.5 rounded-xl border flex items-center justify-between ${
                    c.id === selectedNadzomChapId
                      ? "bg-slate-800 border-emerald-500/60"
                      : "bg-slate-950/60 border-slate-800"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{c.title}</p>
                    <p className="text-[11px] text-slate-400">{c.verses.length} bait</p>
                  </div>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!confirm(`Hapus bab "${c.title}"?`)) return;
                      await fetch(`/api/web-materi/nadzom?kind=chapter&id=${encodeURIComponent(c.id)}`, { method: "DELETE" });
                      await loadModule();
                    }}
                    className="p-1 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {activeChap ? (
              <>
                <form onSubmit={saveVerse} className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
                  <h4 className="text-xs font-bold text-emerald-300">
                    {vForm.id ? "Edit Bait" : "Tambah Bait"} — {activeChap.title}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">No. Bait</label>
                      <input
                        type="number"
                        min={1}
                        value={vForm.number}
                        onChange={(e) => setVForm((f) => ({ ...f, number: Number(e.target.value) || 1 }))}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] text-slate-400 mb-1">Terjemah (opsional)</label>
                      <input
                        value={vForm.translation}
                        onChange={(e) => setVForm((f) => ({ ...f, translation: e.target.value }))}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Teks Arab (2 baris / pisahkan dengan Enter atau /)
                    </label>
                    <textarea
                      required
                      rows={2}
                      dir="rtl"
                      lang="ar"
                      value={vForm.arabic}
                      onChange={(e) => setVForm((f) => ({ ...f, arabic: e.target.value }))}
                      className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-base text-amber-200 font-[var(--font-noto-arabic)]"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    {vForm.id && (
                      <button
                        type="button"
                        onClick={() => setVForm({ id: "", number: activeChap.verses.length + 1, arabic: "", translation: "" })}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300"
                      >
                        Batal Edit
                      </button>
                    )}
                    <button className="px-4 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
                      Simpan Bait
                    </button>
                  </div>
                </form>

                <div className="space-y-1.5 max-h-[42vh] overflow-y-auto">
                  {activeChap.verses.map((v) => (
                    <div
                      key={v.id}
                      className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div>
                        <span className="text-[10px] font-bold text-slate-500">Bait #{v.number}</span>
                        <p dir="rtl" lang="ar" className="text-base text-amber-200 font-[var(--font-noto-arabic)]">
                          {v.arabic}
                        </p>
                        {v.translation && <p className="text-xs text-slate-400 mt-0.5">{v.translation}</p>}
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() =>
                            setVForm({ id: v.id, number: v.number, arabic: v.arabic, translation: v.translation })
                          }
                          className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            await fetch(`/api/web-materi/nadzom?kind=verse&id=${encodeURIComponent(v.id)}`, { method: "DELETE" });
                            await loadModule();
                          }}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">Pilih atau buat bab Nadzom terlebih dahulu.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== SHOROF UI ====================
  if (moduleTab === "shorof") {
    const activeChap = shorofChapters.find((c) => c.id === selectedShorofChapId) || null;
    const addChapter = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newShorofTitle.trim()) return;
      const res = await fetch("/api/web-materi/shorof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "chapter",
          program_id: programId,
          number: shorofChapters.length + 1,
          title: newShorofTitle.trim(),
          pattern: newShorofPattern.trim(),
          shighat: ["madhi", "mudhari", "masdar", "fail", "maful", "amr", "nahi"],
          columnHeaders: ["Madhi", "Mudhari'", "Masdar", "Isim Fa'il", "Isim Maf'ul", "Fi'il Amr", "Fi'il Nahi"],
        }),
      });
      if (res.ok) {
        setNewShorofTitle("");
        onToast("Bab Shorof ditambahkan");
        await loadModule();
      }
    };

    const saveMauzun = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeChap) return;
      const res = await fetch("/api/web-materi/shorof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "mauzun",
          id: mForm.id || undefined,
          chapter_id: activeChap.id,
          title: mForm.title,
          base: mForm.base,
          forms: mForm.forms,
          position: activeChap.mauzuns.length,
        }),
      });
      if (res.ok) {
        setMForm({ id: "", title: "", base: "", forms: {} });
        onToast("Mauzun tersimpan");
        await loadModule();
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">Kelola Bab Tasrif dan daftar Mauzun per program.</p>
          <button
            onClick={handleImportPreset}
            disabled={importing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-semibold hover:bg-amber-500/30"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{importing ? "Mengimpor…" : "Import Paket Shorof Bab I–VI"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2">
            <form onSubmit={addChapter} className="space-y-2 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <input
                value={newShorofTitle}
                onChange={(e) => setNewShorofTitle(e.target.value)}
                placeholder="Judul bab (mis: Bab I Tsulatsi)"
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  value={newShorofPattern}
                  onChange={(e) => setNewShorofPattern(e.target.value)}
                  dir="rtl"
                  placeholder="Wazan"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-amber-200"
                />
                <button className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
                  + Bab
                </button>
              </div>
            </form>
            <div className="space-y-1.5 max-h-[50vh] overflow-y-auto">
              {shorofChapters.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedShorofChapId(c.id)}
                  className={`cursor-pointer p-2.5 rounded-xl border flex items-center justify-between ${
                    c.id === selectedShorofChapId
                      ? "bg-slate-800 border-emerald-500/60"
                      : "bg-slate-950/60 border-slate-800"
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-white">{c.title}</p>
                    <p className="text-[11px] text-amber-300/90" dir="rtl">
                      {c.pattern} · {c.mauzuns.length} mauzun
                    </p>
                  </div>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!confirm(`Hapus bab "${c.title}"?`)) return;
                      await fetch(`/api/web-materi/shorof?kind=chapter&id=${encodeURIComponent(c.id)}`, { method: "DELETE" });
                      await loadModule();
                    }}
                    className="p-1 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {activeChap ? (
              <>
                <form onSubmit={saveMauzun} className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
                  <h4 className="text-xs font-bold text-emerald-300">
                    {mForm.id ? "Edit Mauzun" : "Tambah Mauzun"} — {activeChap.title}
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      value={mForm.title}
                      onChange={(e) => setMForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="Nama mauzun (mis: نَصَرَ - menolong)"
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                    <input
                      value={mForm.base}
                      onChange={(e) => setMForm((f) => ({ ...f, base: e.target.value }))}
                      dir="rtl"
                      placeholder="Bentuk dasar (mis: نَصَرَ)"
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-amber-200"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {activeChap.shighat.map((sh, idx) => (
                      <div key={sh}>
                        <label className="block text-[10px] text-slate-400 mb-0.5">
                          {activeChap.columnHeaders[idx] || sh}
                        </label>
                        <input
                          dir="rtl"
                          lang="ar"
                          value={mForm.forms[sh] || ""}
                          onChange={(e) =>
                            setMForm((f) => ({ ...f, forms: { ...f.forms, [sh]: e.target.value } }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-amber-200"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2">
                    {mForm.id && (
                      <button
                        type="button"
                        onClick={() => setMForm({ id: "", title: "", base: "", forms: {} })}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300"
                      >
                        Batal
                      </button>
                    )}
                    <button className="px-4 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
                      Simpan Mauzun
                    </button>
                  </div>
                </form>

                <div className="space-y-1.5 max-h-[38vh] overflow-y-auto">
                  {activeChap.mauzuns.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{m.title}</p>
                        <p className="text-xs text-amber-200 mt-0.5" dir="rtl">
                          {activeChap.shighat
                            .slice(0, 5)
                            .map((s) => m.forms[s])
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => setMForm({ id: m.id, title: m.title, base: m.base, forms: { ...m.forms } })}
                          className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            await fetch(`/api/web-materi/shorof?kind=mauzun&id=${encodeURIComponent(m.id)}`, { method: "DELETE" });
                            await loadModule();
                          }}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">Pilih atau buat bab Shorof terlebih dahulu.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== ILAL UI ====================
  const addIlalGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIlalGroupTitle.trim()) return;
    const res = await fetch("/api/web-materi/ilal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "group",
        program_id: programId,
        title: newIlalGroupTitle.trim(),
        position: ilalGroups.length,
      }),
    });
    if (res.ok) {
      setNewIlalGroupTitle("");
      onToast("Grup I'lal ditambahkan");
      await loadModule();
    }
  };

  const saveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    let simulation = {};
    try {
      simulation = JSON.parse(rForm.simulationJson || "{}");
    } catch {
      onToast("JSON simulasi tidak valid", "err");
      return;
    }
    const res = await fetch("/api/web-materi/ilal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "rule",
        id: rForm.id,
        program_id: programId,
        group_id: rForm.group_id || ilalGroups[0]?.id,
        rule_number: Number(rForm.rule_number) || 1,
        title: rForm.title,
        summary: rForm.summary,
        condition: rForm.condition,
        change: rForm.change,
        outcome: rForm.outcome,
        process: rForm.processText.split(",").map((s) => s.trim()).filter(Boolean),
        simulation,
      }),
    });
    if (res.ok) {
      setRForm({
        id: undefined,
        group_id: ilalGroups[0]?.id || "",
        rule_number: ilalRules.length + 2,
        title: "",
        summary: "",
        condition: "",
        change: "",
        outcome: "",
        processText: "qalb",
        simulationJson: "{}",
      });
      onToast("Kaidah I'lal tersimpan");
      await loadModule();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-400">Kelola Grup &amp; Kaidah I‘lal khusus program ini.</p>
        <button
          onClick={handleImportPreset}
          disabled={importing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-semibold hover:bg-amber-500/30"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{importing ? "Mengimpor…" : "Import Paket 16 Kaidah I‘lal"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2">
          <form onSubmit={addIlalGroup} className="flex gap-2">
            <input
              value={newIlalGroupTitle}
              onChange={(e) => setNewIlalGroupTitle(e.target.value)}
              placeholder="Grup kaidah baru…"
              className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <button className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
              + Grup
            </button>
          </form>
          <div className="space-y-1.5 max-h-[52vh] overflow-y-auto">
            {ilalRules.map((r) => (
              <div
                key={r.id}
                className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    #{r.rule_number} · {r.title}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{r.summary}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() =>
                      setRForm({
                        id: r.id,
                        group_id: r.group_id,
                        rule_number: r.rule_number,
                        title: r.title,
                        summary: r.summary,
                        condition: r.condition,
                        change: r.change,
                        outcome: r.outcome,
                        processText: (r.process || []).join(", "),
                        simulationJson: JSON.stringify(r.simulation || {}, null, 2),
                      })
                    }
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      await fetch(`/api/web-materi/ilal?id=${r.id}`, { method: "DELETE" });
                      await loadModule();
                    }}
                    className="p-1 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={saveRule} className="lg:col-span-7 rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
          <h4 className="text-xs font-bold text-emerald-300">
            {rForm.id ? "Edit Kaidah I‘lal" : "Tambah Kaidah I‘lal"}
          </h4>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={rForm.group_id}
              onChange={(e) => setRForm((f) => ({ ...f, group_id: e.target.value }))}
              className="col-span-2 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            >
              {ilalGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={rForm.rule_number}
              onChange={(e) => setRForm((f) => ({ ...f, rule_number: Number(e.target.value) || 1 }))}
              placeholder="No."
              className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            />
          </div>
          <input
            required
            value={rForm.title}
            onChange={(e) => setRForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Judul kaidah"
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <input
            value={rForm.summary}
            onChange={(e) => setRForm((f) => ({ ...f, summary: e.target.value }))}
            placeholder="Ringkasan kaidah"
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={rForm.condition}
              onChange={(e) => setRForm((f) => ({ ...f, condition: e.target.value }))}
              placeholder="Syarat"
              className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <input
              value={rForm.outcome}
              onChange={(e) => setRForm((f) => ({ ...f, outcome: e.target.value }))}
              placeholder="Hasil akhir"
              className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            />
          </div>
          <input
            value={rForm.processText}
            onChange={(e) => setRForm((f) => ({ ...f, processText: e.target.value }))}
            placeholder="Proses (pisahkan koma: qalb, naql, hadhf, taskin, idgham)"
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <textarea
            rows={5}
            value={rForm.simulationJson}
            onChange={(e) => setRForm((f) => ({ ...f, simulationJson: e.target.value }))}
            placeholder="JSON simulation"
            className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-emerald-200"
          />
          <div className="flex justify-end">
            <button className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold">
              Simpan Kaidah
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
