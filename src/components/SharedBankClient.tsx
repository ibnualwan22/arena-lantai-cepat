"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  Database,
  Edit3,
  FileSpreadsheet,
  FolderPlus,
  Gamepad2,
  Globe,
  Link2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Chapter, ChapterCategory, Program, SiakadProgram, Vocabulary } from "@/lib/types";
import ExcelImportModal from "./ExcelImportModal";

const COLORS = [
  "#10B981",
  "#3B82F6",
  "#F59E0B",
  "#EC4899",
  "#8B5CF6",
  "#06B6D4",
  "#EF4444",
  "#84CC16",
];

export default function SharedBankClient() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [siakadPrograms, setSiakadPrograms] = useState<SiakadProgram[]>([]);
  const [siakadConnected, setSiakadConnected] = useState(false);
  const [siakadError, setSiakadError] = useState("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [vocabs, setVocabs] = useState<Vocabulary[]>([]);
  const [storageMode, setStorageMode] = useState<"neon" | "local">("neon");

  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [chapterCategoryFilter, setChapterCategoryFilter] = useState<"all" | "mufrodat" | "tabirot">("all");
  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  // Program modal state
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [programForm, setProgramForm] = useState({
    name: "",
    description: "",
    color: "#10B981",
    siakad_program_id: "",
    siakad_program_name: "",
    akbarnas_bulan: "" as "" | "1" | "2",
    enable_roblox: true,
    enable_web: true,
    is_active: true,
  });

  // Chapter modal state
  const [showChapterModal, setShowChapterModal] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [chapterForm, setChapterForm] = useState({
    name: "",
    description: "",
    chapter_number: 1,
    category: "mufrodat" as "mufrodat" | "tabirot",
    color: "#10B981",
    is_active: true,
  });

  // Item modal state
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Vocabulary | null>(null);
  const [itemForm, setItemForm] = useState({
    arabic: "",
    meaning: "",
    latin: "",
    tip: "",
    context: "",
    explanation: "",
    alternativesText: "",
    is_active: true,
  });

  // Bulk & Excel import state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const showToast = useCallback((msg: string, type: "ok" | "err" = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, progRes, chapRes, vocabRes, siakadRes] = await Promise.all([
        fetch("/api/status"),
        fetch("/api/programs"),
        fetch("/api/chapters"),
        fetch("/api/vocabularies"),
        fetch("/api/siakad/programs"),
      ]);
      const [statusData, progData, chapData, vocabData, siakadData] = await Promise.all([
        statusRes.json(),
        progRes.json(),
        chapRes.json(),
        vocabRes.json(),
        siakadRes.json(),
      ]);

      if (statusData?.storageMode) setStorageMode(statusData.storageMode);
      const nextProgs: Program[] = progData.programs || [];
      const nextChaps: Chapter[] = chapData.chapters || [];
      setPrograms(nextProgs);
      setChapters(nextChaps);
      setVocabs(vocabData.vocabularies || []);
      setSiakadConnected(Boolean(siakadData?.connected));
      setSiakadPrograms(siakadData?.programs || []);
      setSiakadError(siakadData?.error || "");

      setSelectedProgramId((prev) => {
        if (prev && nextProgs.some((p) => p.id === prev)) return prev;
        return nextProgs[0]?.id ?? null;
      });
    } catch {
      showToast("Gagal memuat data CMS", "err");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) ?? null,
    [programs, selectedProgramId]
  );

  const sharedChapters = useMemo(() => {
    if (!selectedProgramId) return [];
    return chapters
      .filter(
        (c) =>
          c.program_id === selectedProgramId &&
          (c.category === "mufrodat" || c.category === "tabirot") &&
          (chapterCategoryFilter === "all" || c.category === chapterCategoryFilter)
      )
      .sort((a, b) => a.chapter_number - b.chapter_number || a.id - b.id);
  }, [chapters, selectedProgramId, chapterCategoryFilter]);

  useEffect(() => {
    setSelectedChapterId((prev) => {
      if (prev && sharedChapters.some((c) => c.id === prev)) return prev;
      return sharedChapters[0]?.id ?? null;
    });
  }, [sharedChapters]);

  const selectedChapter = useMemo(
    () => sharedChapters.find((c) => c.id === selectedChapterId) ?? null,
    [sharedChapters, selectedChapterId]
  );

  const chapterItems = useMemo(() => {
    if (!selectedChapterId) return [];
    const q = searchTerm.trim().toLowerCase();
    return vocabs.filter((v) => {
      if (v.chapter_id !== selectedChapterId) return false;
      if (!q) return true;
      return (
        v.arabic.toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q) ||
        v.context.toLowerCase().includes(q)
      );
    });
  }, [vocabs, selectedChapterId, searchTerm]);

  const selectedSiakadObj = useMemo(
    () => siakadPrograms.find((s) => s.id === programForm.siakad_program_id) ?? null,
    [siakadPrograms, programForm.siakad_program_id]
  );

  // ---- Program handlers ----
  const openCreateProgram = () => {
    setEditingProgram(null);
    setProgramForm({
      name: "",
      description: "",
      color: COLORS[programs.length % COLORS.length],
      siakad_program_id: "",
      siakad_program_name: "",
      akbarnas_bulan: "",
      enable_roblox: true,
      enable_web: true,
      is_active: true,
    });
    setShowProgramModal(true);
  };

  const openEditProgram = (p: Program) => {
    setEditingProgram(p);
    setProgramForm({
      name: p.name,
      description: p.description,
      color: p.color,
      siakad_program_id: p.siakad_program_id || "",
      siakad_program_name: p.siakad_program_name || "",
      akbarnas_bulan: p.akbarnas_bulan ? (String(p.akbarnas_bulan) as "1" | "2") : "",
      enable_roblox: p.enable_roblox,
      enable_web: p.enable_web,
      is_active: p.is_active,
    });
    setShowProgramModal(true);
  };

  const saveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedSiakad = siakadPrograms.find((s) => s.id === programForm.siakad_program_id);
    const payload = {
      name: programForm.name,
      description: programForm.description,
      color: programForm.color,
      siakad_program_id: programForm.siakad_program_id || null,
      siakad_program_name: matchedSiakad?.nama_indo || programForm.siakad_program_name || "",
      akbarnas_bulan: programForm.akbarnas_bulan ? Number(programForm.akbarnas_bulan) : null,
      enable_roblox: programForm.enable_roblox,
      enable_web: programForm.enable_web,
      is_active: programForm.is_active,
    };

    const res = await fetch(
      editingProgram ? `/api/programs/${editingProgram.id}` : "/api/programs",
      {
        method: editingProgram ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal menyimpan program", "err");
      return;
    }
    setShowProgramModal(false);
    showToast(editingProgram ? "Program diperbarui" : "Program berhasil dibuat");
    if (!editingProgram && data.program?.id) {
      setSelectedProgramId(data.program.id);
    }
    await loadAll();
  };

  const removeProgram = async (p: Program) => {
    if (!confirm(`Hapus program "${p.name}" beserta seluruh bab & materinya?`)) return;
    const res = await fetch(`/api/programs/${p.id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Gagal menghapus program", "err");
      return;
    }
    showToast("Program dihapus");
    await loadAll();
  };

  // ---- Chapter handlers ----
  const openCreateChapter = (defaultCat: "mufrodat" | "tabirot" = "mufrodat") => {
    if (!selectedProgramId) return;
    const catChaps = chapters.filter(
      (c) => c.program_id === selectedProgramId && c.category === defaultCat
    );
    setEditingChapter(null);
    setChapterForm({
      name: "",
      description: "",
      chapter_number: Math.max(0, ...catChaps.map((c) => c.chapter_number)) + 1,
      category: defaultCat,
      color: selectedProgram?.color || "#10B981",
      is_active: true,
    });
    setShowChapterModal(true);
  };

  const openEditChapter = (c: Chapter) => {
    setEditingChapter(c);
    setChapterForm({
      name: c.name,
      description: c.description,
      chapter_number: c.chapter_number,
      category: c.category === "tabirot" ? "tabirot" : "mufrodat",
      color: c.color,
      is_active: c.is_active,
    });
    setShowChapterModal(true);
  };

  const saveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgramId) return;
    const payload = {
      program_id: selectedProgramId,
      name: chapterForm.name,
      description: chapterForm.description,
      chapter_number: Number(chapterForm.chapter_number) || 1,
      category: chapterForm.category as ChapterCategory,
      color: chapterForm.color,
      is_active: chapterForm.is_active,
    };
    const res = await fetch(
      editingChapter ? `/api/chapters/${editingChapter.id}` : "/api/chapters",
      {
        method: editingChapter ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal menyimpan bab", "err");
      return;
    }
    setShowChapterModal(false);
    showToast(editingChapter ? "Bab diperbarui" : "Bab berhasil dibuat");
    if (!editingChapter && data.chapter?.id) setSelectedChapterId(data.chapter.id);
    await loadAll();
  };

  const removeChapter = async (c: Chapter) => {
    if (!confirm(`Hapus bab "${c.name}" beserta seluruh itemnya?`)) return;
    const res = await fetch(`/api/chapters/${c.id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Gagal menghapus bab", "err");
      return;
    }
    showToast("Bab dihapus");
    await loadAll();
  };

  // ---- Item handlers ----
  const openCreateItem = () => {
    if (!selectedChapterId) return;
    setEditingItem(null);
    setItemForm({
      arabic: "",
      meaning: "",
      latin: "",
      tip: "",
      context: "",
      explanation: "",
      alternativesText: "",
      is_active: true,
    });
    setShowItemModal(true);
  };

  const openEditItem = (v: Vocabulary) => {
    setEditingItem(v);
    setItemForm({
      arabic: v.arabic,
      meaning: v.meaning,
      latin: v.latin || "",
      tip: v.tip || "",
      context: v.context || "",
      explanation: v.explanation || "",
      alternativesText: (v.alternatives || []).join("\n"),
      is_active: v.is_active,
    });
    setShowItemModal(true);
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChapterId) return;
    const payload = {
      chapter_id: selectedChapterId,
      arabic: itemForm.arabic,
      meaning: itemForm.meaning,
      latin: itemForm.latin,
      tip: itemForm.tip,
      context: itemForm.context,
      explanation: itemForm.explanation,
      alternatives: itemForm.alternativesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      is_active: itemForm.is_active,
    };
    const res = await fetch(
      editingItem ? `/api/vocabularies/${editingItem.id}` : "/api/vocabularies",
      {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal menyimpan item", "err");
      return;
    }
    setShowItemModal(false);
    showToast(editingItem ? "Materi diperbarui" : "Materi ditambahkan");
    await loadAll();
  };

  const removeItem = async (v: Vocabulary) => {
    if (!confirm(`Hapus "${v.arabic}" (${v.meaning})?`)) return;
    const res = await fetch(`/api/vocabularies/${v.id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Gagal menghapus materi", "err");
      return;
    }
    showToast("Materi dihapus");
    await loadAll();
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChapterId) return;
    const lines = bulkText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const items = [];
    for (const line of lines) {
      const parts = line.split("|").map((p) => p.trim());
      if (parts.length < 2 || !parts[0] || !parts[1]) continue;
      items.push({
        chapter_id: selectedChapterId,
        arabic: parts[0],
        meaning: parts[1],
        context: parts[2] || "",
        explanation: parts[3] || "",
        tip: parts[3] || "",
      });
    }
    if (items.length === 0) {
      showToast("Format tidak valid. Gunakan: Arab | Arti | Konteks (opsional)", "err");
      return;
    }
    const res = await fetch("/api/vocabularies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal mengimpor", "err");
      return;
    }
    setBulkText("");
    setShowBulkModal(false);
    showToast(`Berhasil menambahkan ${items.length} materi`);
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

      {/* Banner status */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
            <Database className="w-3.5 h-3.5" />
            <span>Single Source of Truth · Mufrodat &amp; Ta’birot</span>
          </div>
          <h2 className="text-lg font-bold text-white">
            Bank Program, Mufrodat &amp; Ta’birot Bersama
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Semua Program, Bab Mufrodat, dan Bab Ta’birot di sini otomatis dipakai bersama oleh{" "}
            <strong className="text-slate-200">Game Roblox</strong> dan{" "}
            <strong className="text-slate-200">Web Mufrodatuna</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              storageMode === "neon"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-amber-500/10 border-amber-500/30 text-amber-300"
            }`}
          >
            DB: {storageMode === "neon" ? "Neon PostgreSQL" : "Local JSON Fallback"}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              siakadConnected
                ? "bg-sky-500/10 border-sky-500/30 text-sky-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
            title={siakadError || "Terhubung ke API Program SIAKAD"}
          >
            SIAKAD: {siakadConnected ? `${siakadPrograms.length} Program` : "Belum terhubung"}
          </span>
          <button
            onClick={() => void loadAll()}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="Muat ulang"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* 3-Column Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Column 1: Programs */}
        <section className="lg:col-span-3 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Program ({programs.length})</h3>
            <button
              onClick={openCreateProgram}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Baru</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
            {programs.map((p) => {
              const active = p.id === selectedProgramId;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProgramId(p.id)}
                  className={`cursor-pointer rounded-xl p-3 border transition-all ${
                    active
                      ? "bg-slate-800 border-emerald-500/60 shadow-sm"
                      : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: p.color }}
                        />
                        <p className="text-xs font-bold text-white truncate">{p.name}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 mt-1.5">
                        {p.siakad_program_id ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-semibold">
                            <Link2 className="w-2.5 h-2.5" />
                            {p.siakad_program_name || "SIAKAD"}
                            {p.akbarnas_bulan ? ` · B${p.akbarnas_bulan}` : ""}
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                            Belum link SIAKAD
                          </span>
                        )}
                        {p.enable_roblox && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px]">
                            Roblox
                          </span>
                        )}
                        {p.enable_web && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px]">
                            Web
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditProgram(p);
                        }}
                        className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white"
                        title="Edit Program"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          void removeProgram(p);
                        }}
                        className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                        title="Hapus Program"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {programs.length === 0 && !loading && (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada program. Klik &quot;Baru&quot; untuk menambahkan.
              </p>
            )}
          </div>
        </section>

        {/* Column 2: Chapters (Mufrodat & Ta'birot) */}
        <section className="lg:col-span-3 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">Bab Materi</h3>
              <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                {selectedProgram?.name || "Pilih program"}
              </p>
            </div>
            <button
              disabled={!selectedProgram}
              onClick={() =>
                openCreateChapter(chapterCategoryFilter === "tabirot" ? "tabirot" : "mufrodat")
              }
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-semibold"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Bab</span>
            </button>
          </div>

          {/* Filter Mufrodat / Ta'birot */}
          <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-semibold">
            {(["all", "mufrodat", "tabirot"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setChapterCategoryFilter(tab)}
                className={`py-1.5 rounded-lg transition-colors ${
                  chapterCategoryFilter === tab
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab === "all" ? "Semua" : tab === "mufrodat" ? "Mufrodat" : "Ta’birot"}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[58vh] overflow-y-auto pr-1">
            {sharedChapters.map((c) => {
              const active = c.id === selectedChapterId;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedChapterId(c.id)}
                  className={`cursor-pointer rounded-xl p-3 border transition-all ${
                    active
                      ? "bg-slate-800 border-emerald-500/60"
                      : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            c.category === "tabirot"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {c.category === "tabirot" ? "Ta’birot" : "Mufrodat"}
                        </span>
                        <span className="text-[10px] text-slate-500">Bab {c.chapter_number}</span>
                      </div>
                      <p className="text-xs font-bold text-white truncate">{c.name}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {c.vocab_count ?? 0} item
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditChapter(c);
                        }}
                        className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          void removeChapter(c);
                        }}
                        className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {sharedChapters.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada bab Mufrodat / Ta’birot pada program ini.
              </p>
            )}
          </div>

          {selectedProgram && (
            <div className="mt-auto pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>Uslub, Qiroah, Nadzom, Shorof, Ilal?</span>
              <Link
                href={`/mufrodatuna?programId=${selectedProgram.id}`}
                className="text-emerald-400 hover:underline font-semibold"
              >
                Kelola Web →
              </Link>
            </div>
          )}
        </section>

        {/* Column 3: Vocabularies / Expressions */}
        <section className="lg:col-span-6 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">
                  {selectedChapter
                    ? `Bab ${selectedChapter.chapter_number}: ${selectedChapter.name}`
                    : "Pilih Bab"}
                </h3>
                {selectedChapter && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      selectedChapter.category === "tabirot"
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-emerald-500/15 text-emerald-300"
                    }`}
                  >
                    {selectedChapter.category === "tabirot" ? "Ta’birot" : "Mufrodat"}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {selectedChapter?.category === "tabirot"
                  ? "Isi kolom Konteks Percakapan agar mode Sambung Percakapan di Mufrodatuna aktif."
                  : "Setiap kata di sini langsung tersedia di Game Roblox & Web Mufrodatuna."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                disabled={!selectedChapter}
                onClick={() => setShowExcelModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/30 disabled:opacity-40 text-xs font-bold text-amber-200"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import Excel</span>
              </button>
              <button
                disabled={!selectedChapter}
                onClick={() => setShowBulkModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Teks Massal</span>
              </button>
              <button
                disabled={!selectedChapter}
                onClick={openCreateItem}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-xs font-bold text-slate-950"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Item</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari teks Arab, arti, atau konteks…"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-2 max-h-[56vh] overflow-y-auto pr-1">
            {chapterItems.map((v) => (
              <div
                key={v.id}
                className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span
                      dir="rtl"
                      lang="ar"
                      className="text-xl font-bold text-amber-200 font-[var(--font-noto-arabic)]"
                    >
                      {v.arabic}
                    </span>
                    <span className="text-sm font-semibold text-white">{v.meaning}</span>
                    {!v.is_active && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        Nonaktif
                      </span>
                    )}
                  </div>
                  {v.context && (
                    <p className="text-xs text-sky-300/90 mt-1 flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 shrink-0" />
                      <span>{v.context}</span>
                    </p>
                  )}
                  {(v.explanation || v.tip) && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Catatan: {v.explanation || v.tip}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEditItem(v)}
                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => void removeItem(v)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {selectedChapter && chapterItems.length === 0 && (
              <div className="text-center py-10 text-xs text-slate-500">
                Belum ada item di bab ini. Klik &quot;Tambah Item&quot; atau &quot;Import Massal&quot;.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal Program */}
      {showProgramModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">
                {editingProgram ? "Ubah Program" : "Program Baru"}
              </h3>
              <button
                onClick={() => setShowProgramModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveProgram} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Tautkan ke Program SIAKAD
                </label>
                <select
                  value={programForm.siakad_program_id}
                  onChange={(e) => {
                    const id = e.target.value;
                    const found = siakadPrograms.find((s) => s.id === id);
                    setProgramForm((f) => ({
                      ...f,
                      siakad_program_id: id,
                      siakad_program_name: found?.nama_indo || "",
                      name: f.name || found?.nama_indo || "",
                      akbarnas_bulan: found?.isAkbarnas ? f.akbarnas_bulan || "1" : "",
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="">— Tidak tertaut ke SIAKAD —</option>
                  {siakadPrograms.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.nama_indo} ({sp.kategori}
                      {sp.isAkbarnas ? ` · ${sp.durasiBulan} Bulan` : ""})
                    </option>
                  ))}
                </select>
                {!siakadConnected && (
                  <p className="text-[11px] text-amber-300 mt-1">
                    API Program SIAKAD belum terhubung ({siakadError || "cek SIAKAD_API_URL & SIAKAD_API_KEY"}).
                  </p>
                )}
              </div>

              {(selectedSiakadObj?.isAkbarnas || programForm.akbarnas_bulan !== "") && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3">
                  <label className="block text-xs font-bold text-amber-300 mb-1">
                    Periode Bulan Khusus Akbarnas
                  </label>
                  <select
                    value={programForm.akbarnas_bulan}
                    onChange={(e) =>
                      setProgramForm((f) => ({
                        ...f,
                        akbarnas_bulan: e.target.value as "" | "1" | "2",
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-500/40 text-xs text-white"
                  >
                    <option value="">Bukan pemisahan bulan</option>
                    <option value="1">Akbarnas — Bulan 1</option>
                    <option value="2">Akbarnas — Bulan 2</option>
                  </select>
                  <p className="text-[11px] text-amber-200/80 mt-1.5">
                    Buat 2 program terpisah untuk Akbarnas (Bulan 1 &amp; Bulan 2). Di Mufrodatuna,
                    santri Bulan 1 hanya melihat Bulan 1; santri Bulan 2 melihat Bulan 1 + Bulan 2.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nama Program di CMS
                </label>
                <input
                  type="text"
                  required
                  value={programForm.name}
                  onChange={(e) => setProgramForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Akbarnas Bulan 1 / I'dad Lughawi"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={programForm.description}
                  onChange={(e) => setProgramForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Warna</label>
                <div className="flex items-center gap-2">
                  {COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setProgramForm((f) => ({ ...f, color: c }))}
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center ${
                        programForm.color === c ? "border-white scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {programForm.color === c && <Check className="w-3.5 h-3.5 text-slate-950" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={programForm.enable_roblox}
                    onChange={(e) =>
                      setProgramForm((f) => ({ ...f, enable_roblox: e.target.checked }))
                    }
                  />
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5 text-indigo-400" />
                    Tampil di Roblox
                  </span>
                </label>
                <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={programForm.enable_web}
                    onChange={(e) =>
                      setProgramForm((f) => ({ ...f, enable_web: e.target.checked }))
                    }
                  />
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-amber-400" />
                    Tampil di Mufrodatuna
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProgramModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950"
                >
                  Simpan Program
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chapter */}
      {showChapterModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">
                {editingChapter ? "Ubah Bab" : "Bab Baru (Mufrodat / Ta’birot)"}
              </h3>
              <button
                onClick={() => setShowChapterModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveChapter} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Jenis Materi Bab
                  </label>
                  <select
                    value={chapterForm.category}
                    onChange={(e) =>
                      setChapterForm((f) => ({
                        ...f,
                        category: e.target.value as "mufrodat" | "tabirot",
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="mufrodat">Mufrodat (Kosakata)</option>
                    <option value="tabirot">Ta’birot (Ungkapan)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nomor Bab
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={chapterForm.chapter_number}
                    onChange={(e) =>
                      setChapterForm((f) => ({ ...f, chapter_number: Number(e.target.value) || 1 }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Judul Bab</label>
                <input
                  type="text"
                  required
                  value={chapterForm.name}
                  onChange={(e) => setChapterForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Benda di Kelas / Sapaan Harian"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={chapterForm.description}
                  onChange={(e) => setChapterForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowChapterModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950"
                >
                  Simpan Bab
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Item */}
      {showItemModal && selectedChapter && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">
                {editingItem ? "Ubah Materi" : "Tambah Materi"} (
                {selectedChapter.category === "tabirot" ? "Ta’birot" : "Mufrodat"})
              </h3>
              <button
                onClick={() => setShowItemModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Teks Arab (berharakat)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  lang="ar"
                  required
                  value={itemForm.arabic}
                  onChange={(e) => setItemForm((f) => ({ ...f, arabic: e.target.value }))}
                  placeholder="كِتَابٌ / صَبَاحُ الْخَيْرِ"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-lg text-amber-200 font-[var(--font-noto-arabic)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Arti Bahasa Indonesia
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.meaning}
                  onChange={(e) => setItemForm((f) => ({ ...f, meaning: e.target.value }))}
                  placeholder="buku / selamat pagi"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              {selectedChapter.category === "tabirot" && (
                <div>
                  <label className="block text-xs font-semibold text-amber-300 mb-1">
                    Konteks Situasi (untuk mode Sambung Percakapan di Mufrodatuna)
                  </label>
                  <textarea
                    rows={2}
                    value={itemForm.context}
                    onChange={(e) => setItemForm((f) => ({ ...f, context: e.target.value }))}
                    placeholder="Contoh: Kamu bertemu teman pada pagi hari. Bagaimana kamu menyapanya?"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-xs text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Penjelasan / Tip (opsional)
                </label>
                <textarea
                  rows={2}
                  value={itemForm.explanation}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, explanation: e.target.value, tip: e.target.value }))
                  }
                  placeholder="Penjelasan singkat yang tampil setelah santri menjawab"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Variasi Jawaban Susun Kata (opsional, 1 per baris)
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  lang="ar"
                  value={itemForm.alternativesText}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, alternativesText: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={itemForm.is_active}
                  onChange={(e) => setItemForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                <span>Aktif ditampilkan di game</span>
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950"
                >
                  Simpan Materi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Bulk Import */}
      {showBulkModal && selectedChapter && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white">
                Import Massal ke {selectedChapter.name}
              </h3>
              <button
                onClick={() => setShowBulkModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Satu baris satu item dengan format:{" "}
              <code className="text-emerald-300">Teks Arab | Arti | Konteks (opsional) | Tip</code>
            </p>
            <form onSubmit={handleBulkImport} className="space-y-3">
              <textarea
                rows={8}
                required
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={"كِتَابٌ | buku\nقَلَمٌ | pena"}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950"
                >
                  Import Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Import Excel (Mufrodat / Ta'birot) */}
      {selectedChapter && (
        <ExcelImportModal
          open={showExcelModal}
          onClose={() => setShowExcelModal(false)}
          chapterId={selectedChapter.id}
          chapterName={selectedChapter.name}
          category={selectedChapter.category === "tabirot" ? "tabirot" : "mufrodat"}
          onImported={(count) => {
            showToast(`Berhasil mengimpor ${count} materi dari Excel`);
            void loadAll();
          }}
        />
      )}
    </div>
  );
}
