"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Check,
  Edit3,
  FileSpreadsheet,
  FolderPlus,
  Globe,
  Link2,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  WEB_GAME_META,
  normalizeWebGameConfig,
  type Chapter,
  type Program,
  type Vocabulary,
  type WebGameCategory,
  type WebGameConfig,
} from "@/lib/types";
import WebSpecialEditors from "./WebSpecialEditors";
import ExcelImportModal from "./ExcelImportModal";

type SubTab = "config" | "uslub" | "qiroah" | "kalam" | "nadzom" | "shorof" | "ilal";

export default function MufrodatunaSectionClient() {
  const searchParams = useSearchParams();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [vocabs, setVocabs] = useState<Vocabulary[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [subTab, setSubTab] = useState<SubTab>("config");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  // Editable game config draft for selected program
  const [draftConfig, setDraftConfig] = useState<WebGameConfig | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  // Uslub state
  const [selectedUslubChapId, setSelectedUslubChapId] = useState<number | null>(null);
  const [newUslubChapName, setNewUslubChapName] = useState("");
  const [newUslubChapDesc, setNewUslubChapDesc] = useState("");
  const [showUslubItemModal, setShowUslubItemModal] = useState(false);
  const [showUslubExcelModal, setShowUslubExcelModal] = useState(false);
  const [editingUslubItem, setEditingUslubItem] = useState<Vocabulary | null>(null);
  const [uslubForm, setUslubForm] = useState({
    arabic: "",
    meaning: "",
    pattern: "",
    blank: "",
    explanation: "",
  });

  const showToast = useCallback((msg: string, type: "ok" | "err" = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, vRes] = await Promise.all([
        fetch("/api/programs"),
        fetch("/api/chapters?category=uslub"),
        fetch("/api/vocabularies"),
      ]);
      const [pData, cData, vData] = await Promise.all([pRes.json(), cRes.json(), vRes.json()]);
      const nextProgs: Program[] = pData.programs || [];
      setPrograms(nextProgs);
      setChapters(cData.chapters || []);
      setVocabs(vData.vocabularies || []);

      const qPid = Number(searchParams.get("programId") || 0);
      setSelectedProgramId((prev) => {
        if (prev && nextProgs.some((p) => p.id === prev)) return prev;
        if (qPid && nextProgs.some((p) => p.id === qPid)) return qPid;
        return nextProgs[0]?.id ?? null;
      });
    } catch {
      showToast("Gagal memuat data Mufrodatuna", "err");
    } finally {
      setLoading(false);
    }
  }, [searchParams, showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) ?? null,
    [programs, selectedProgramId]
  );

  useEffect(() => {
    if (selectedProgram) {
      setDraftConfig(normalizeWebGameConfig(selectedProgram.web_game_config));
    } else {
      setDraftConfig(null);
    }
  }, [selectedProgram]);

  const uslubChapters = useMemo(() => {
    if (!selectedProgramId) return [];
    return chapters
      .filter((c) => c.program_id === selectedProgramId && c.category === "uslub")
      .sort((a, b) => a.chapter_number - b.chapter_number || a.id - b.id);
  }, [chapters, selectedProgramId]);

  useEffect(() => {
    setSelectedUslubChapId((prev) =>
      prev && uslubChapters.some((c) => c.id === prev) ? prev : uslubChapters[0]?.id ?? null
    );
  }, [uslubChapters]);

  const uslubItems = useMemo(() => {
    if (!selectedUslubChapId) return [];
    return vocabs.filter((v) => v.chapter_id === selectedUslubChapId);
  }, [vocabs, selectedUslubChapId]);

  const toggleCategory = (cat: WebGameCategory) => {
    setDraftConfig((cur) => {
      if (!cur) return cur;
      return { ...cur, [cat]: { ...cur[cat], enabled: !cur[cat].enabled } };
    });
  };

  const toggleMode = (cat: WebGameCategory, modeId: string) => {
    setDraftConfig((cur) => {
      if (!cur) return cur;
      const existing = cur[cat].modes;
      const has = existing.includes(modeId);
      const nextModes = has ? existing.filter((m) => m !== modeId) : [...existing, modeId];
      if (nextModes.length === 0) return cur; // minimal 1 mode jika kategori aktif
      return { ...cur, [cat]: { ...cur[cat], modes: nextModes } };
    });
  };

  const saveGameConfig = async () => {
    if (!selectedProgram || !draftConfig) return;
    setSavingConfig(true);
    try {
      const res = await fetch(`/api/programs/${selectedProgram.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ web_game_config: draftConfig }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan konfigurasi game", "err");
        return;
      }
      showToast(`Konfigurasi game "${selectedProgram.name}" tersimpan!`);
      await loadAll();
    } finally {
      setSavingConfig(false);
    }
  };

  const createUslubChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgramId || !newUslubChapName.trim()) return;
    const res = await fetch("/api/chapters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        program_id: selectedProgramId,
        category: "uslub",
        name: newUslubChapName.trim(),
        description: newUslubChapDesc.trim(),
        color: selectedProgram?.color || "#10B981",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal membuat bab Uslub", "err");
      return;
    }
    setNewUslubChapName("");
    setNewUslubChapDesc("");
    if (data.chapter?.id) setSelectedUslubChapId(data.chapter.id);
    showToast("Bab Uslub ditambahkan");
    await loadAll();
  };

  const saveUslubItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUslubChapId) return;
    const res = await fetch(
      editingUslubItem ? `/api/vocabularies/${editingUslubItem.id}` : "/api/vocabularies",
      {
        method: editingUslubItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapter_id: selectedUslubChapId,
          arabic: uslubForm.arabic,
          meaning: uslubForm.meaning,
          pattern: uslubForm.pattern,
          blank: uslubForm.blank,
          explanation: uslubForm.explanation,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal menyimpan item Uslub", "err");
      return;
    }
    setShowUslubItemModal(false);
    showToast("Item Uslub tersimpan");
    await loadAll();
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-xl border ${
            toast.type === "ok"
              ? "bg-emerald-950/95 border-emerald-500/40 text-emerald-200"
              : "bg-rose-950/95 border-rose-500/40 text-rose-200"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Header + Program Selector */}
      <div className="rounded-2xl bg-amber-950/25 border border-amber-500/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider mb-1">
            <Globe className="w-4 h-4" />
            <span>Halaman Khusus Game Web Mufrodatuna</span>
          </div>
          <h2 className="text-lg font-bold text-white">
            Konfigurasi Jenis Game &amp; Bank Soal Web per Program
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Atur game apa saja yang dimuat untuk setiap program di{" "}
            <code className="text-amber-200">siakad.markazarabiyah.site/game</code>, lalu isi bank
            materi khususnya. Untuk <strong className="text-emerald-300">Mufrodat &amp; Ta’birot</strong>{" "}
            dikelola satu sumber di{" "}
            <Link href="/" className="underline text-amber-300">
              Bank Bersama
            </Link>
            .
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedProgramId ?? ""}
            onChange={(e) => setSelectedProgramId(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-amber-500/40 text-xs font-bold text-white min-w-[230px]"
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.akbarnas_bulan ? ` (Bulan ${p.akbarnas_bulan})` : ""}
              </option>
            ))}
          </select>
          <button
            onClick={() => void loadAll()}
            className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {selectedProgram && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: selectedProgram.color }}
            />
            <span className="font-bold text-white">{selectedProgram.name}</span>
            {selectedProgram.siakad_program_id ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 font-semibold text-[11px]">
                <Link2 className="w-3 h-3" />
                SIAKAD: {selectedProgram.siakad_program_name || selectedProgram.siakad_program_id}
                {selectedProgram.akbarnas_bulan ? ` · Bulan ${selectedProgram.akbarnas_bulan}` : ""}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 text-[11px]">
                Belum dikaitkan ke Program SIAKAD (atur di Bank Bersama)
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Tahfidz (Sambung Ayat) otomatis aktif untuk semua program
          </span>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "config", label: "Konfigurasi Game Program", icon: Sliders },
          { id: "uslub", label: "Bank Uslub", icon: BookOpen },
          { id: "qiroah", label: "Bank Qiroah", icon: BookOpen },
          { id: "kalam", label: "Bank Kalam", icon: MessageCircle },
          { id: "nadzom", label: "Bank Nadzom", icon: BookOpen },
          { id: "shorof", label: "Bank Shorof", icon: BookOpen },
          { id: "ilal", label: "Bank I‘lal", icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          const catEnabled =
            t.id === "config" ||
            !draftConfig ||
            draftConfig[t.id as WebGameCategory]?.enabled;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as SubTab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                active
                  ? "bg-amber-500 border-amber-400 text-slate-950"
                  : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {t.id !== "config" && !catEnabled && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                  Off
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Konfigurasi Game Aktif per Program */}
      {subTab === "config" && draftConfig && selectedProgram && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Object.keys(WEB_GAME_META) as WebGameCategory[]).map((cat) => {
              const meta = WEB_GAME_META[cat];
              const cfg = draftConfig[cat];
              return (
                <div
                  key={cat}
                  className={`rounded-2xl p-4 border transition-all ${
                    cfg.enabled
                      ? "bg-slate-900/90 border-emerald-500/40"
                      : "bg-slate-950/60 border-slate-800/80 opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">{meta.label}</h3>
                      <p className="text-[11px] text-slate-400">{meta.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                        cfg.enabled
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {cfg.enabled ? "Aktif" : "Nonaktif"}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {meta.modes.map((m) => {
                      const checked = cfg.modes.includes(m.id);
                      return (
                        <label
                          key={m.id}
                          className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs cursor-pointer ${
                            cfg.enabled && checked
                              ? "bg-slate-950 border-slate-700 text-slate-100"
                              : "bg-slate-950/40 border-slate-800/60 text-slate-500"
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!cfg.enabled}
                            checked={checked}
                            onChange={() => toggleMode(cat, m.id)}
                            className="mt-0.5"
                          />
                          <div>
                            <span className="font-semibold block">{m.label}</span>
                            <span className="text-[11px] text-slate-400">{m.description}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => void saveGameConfig()}
              disabled={savingConfig}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-bold"
            >
              <Save className="w-4 h-4" />
              <span>{savingConfig ? "Menyimpan…" : "Simpan Konfigurasi Game Program"}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Bank Uslub */}
      {subTab === "uslub" && selectedProgram && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Bab Uslub</h3>
            <form onSubmit={createUslubChapter} className="space-y-2">
              <input
                required
                value={newUslubChapName}
                onChange={(e) => setNewUslubChapName(e.target.value)}
                placeholder="Judul bab Uslub (mis: Aku ingin…)"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                value={newUslubChapDesc}
                onChange={(e) => setNewUslubChapDesc(e.target.value)}
                placeholder="Deskripsi singkat"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <button className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Tambah Bab Uslub</span>
              </button>
            </form>

            <div className="space-y-1.5">
              {uslubChapters.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedUslubChapId(c.id)}
                  className={`cursor-pointer p-3 rounded-xl border flex items-center justify-between ${
                    c.id === selectedUslubChapId
                      ? "bg-slate-800 border-amber-500/60"
                      : "bg-slate-950/60 border-slate-800"
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-white">{c.name}</p>
                    <p className="text-[11px] text-slate-400">{c.vocab_count ?? 0} pola</p>
                  </div>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!confirm(`Hapus bab Uslub "${c.name}"?`)) return;
                      await fetch(`/api/chapters/${c.id}`, { method: "DELETE" });
                      await loadAll();
                    }}
                    className="p-1 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">Daftar Pola Kalimat (Uslub)</h3>
              <div className="flex items-center gap-2">
                <button
                  disabled={!selectedUslubChapId}
                  onClick={() => setShowUslubExcelModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/30 disabled:opacity-40 text-amber-200 text-xs font-bold"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Import Excel</span>
                </button>
                <button
                  disabled={!selectedUslubChapId}
                  onClick={() => {
                    setEditingUslubItem(null);
                    setUslubForm({ arabic: "", meaning: "", pattern: "", blank: "", explanation: "" });
                    setShowUslubItemModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 disabled:opacity-40 text-slate-950 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Pola</span>
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {uslubItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start justify-between gap-3"
                >
                  <div>
                    <p dir="rtl" lang="ar" className="text-lg font-bold text-amber-200 font-[var(--font-noto-arabic)]">
                      {item.arabic}
                    </p>
                    <p className="text-xs text-white font-semibold">{item.meaning}</p>
                    {item.pattern && (
                      <p className="text-xs text-emerald-300 mt-1" dir="rtl">
                        Pola: {item.pattern} · Jawaban: {item.blank}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setEditingUslubItem(item);
                        setUslubForm({
                          arabic: item.arabic,
                          meaning: item.meaning,
                          pattern: item.pattern,
                          blank: item.blank,
                          explanation: item.explanation,
                        });
                        setShowUslubItemModal(true);
                      }}
                      className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await fetch(`/api/vocabularies/${item.id}`, { method: "DELETE" });
                        await loadAll();
                      }}
                      className="p-1.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {selectedUslubChapId && uslubItems.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">Belum ada pola di bab ini.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TABS 3-7: Qiroah, Kalam, Nadzom, Shorof, Ilal */}
      {selectedProgram &&
        (subTab === "qiroah" || subTab === "kalam" || subTab === "nadzom" || subTab === "shorof" || subTab === "ilal") && (
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5">
            <WebSpecialEditors
              programId={selectedProgram.id}
              moduleTab={subTab}
              onToast={showToast}
            />
          </div>
        )}

      {/* Modal Item Uslub */}
      {showUslubItemModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">
                {editingUslubItem ? "Edit Pola Uslub" : "Tambah Pola Uslub"}
              </h3>
              <button
                onClick={() => setShowUslubItemModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveUslubItem} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Kalimat Arab Utuh</label>
                <input
                  required
                  dir="rtl"
                  lang="ar"
                  value={uslubForm.arabic}
                  onChange={(e) => setUslubForm((f) => ({ ...f, arabic: e.target.value }))}
                  placeholder="أُرِيدُ كِتَابًا"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-lg text-amber-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Arti Bahasa Indonesia</label>
                <input
                  required
                  value={uslubForm.meaning}
                  onChange={(e) => setUslubForm((f) => ({ ...f, meaning: e.target.value }))}
                  placeholder="saya ingin sebuah buku"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-emerald-300 mb-1">
                    Pola (pakai satu ___)
                  </label>
                  <input
                    required
                    dir="rtl"
                    lang="ar"
                    value={uslubForm.pattern}
                    onChange={(e) => setUslubForm((f) => ({ ...f, pattern: e.target.value }))}
                    placeholder="أُرِيدُ ___"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-emerald-500/40 text-base text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-300 mb-1">
                    Jawaban bagian kosong
                  </label>
                  <input
                    required
                    dir="rtl"
                    lang="ar"
                    value={uslubForm.blank}
                    onChange={(e) => setUslubForm((f) => ({ ...f, blank: e.target.value }))}
                    placeholder="كِتَابًا"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-emerald-500/40 text-base text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Penjelasan (opsional)</label>
                <textarea
                  rows={2}
                  value={uslubForm.explanation}
                  onChange={(e) => setUslubForm((f) => ({ ...f, explanation: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUslubItemModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Simpan Pola</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Import Excel Uslub */}
      {selectedUslubChapId && (
        <ExcelImportModal
          open={showUslubExcelModal}
          onClose={() => setShowUslubExcelModal(false)}
          chapterId={selectedUslubChapId}
          chapterName={
            uslubChapters.find((c) => c.id === selectedUslubChapId)?.name || "Bab Uslub"
          }
          category="uslub"
          onImported={(count) => {
            showToast(`Berhasil mengimpor ${count} pola Uslub dari Excel`);
            void loadAll();
          }}
        />
      )}
    </div>
  );
}
