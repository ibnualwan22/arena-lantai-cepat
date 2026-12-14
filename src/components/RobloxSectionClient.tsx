"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Gamepad2,
  KeyRound,
  Plus,
  RefreshCw,
  Save,
  Sliders,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import {
  DIFFICULTY_PRESETS,
  type Chapter,
  type CustomSession,
  type DifficultyPreset,
  type GameSettings,
  type PlayerStat,
  type Program,
  type ProgramLeaderboard,
  type QuestionMode,
} from "@/lib/types";

export default function RobloxSectionClient() {
  const [tab, setTab] = useState<"sesi" | "kesulitan" | "peringkat" | "integrasi">("sesi");
  const [programs, setPrograms] = useState<Program[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [sessions, setSessions] = useState<CustomSession[]>([]);
  const [settings, setSettings] = useState<GameSettings | null>(null);
  const [leaderboard, setLeaderboard] = useState<PlayerStat[]>([]);
  const [programLeaderboards, setProgramLeaderboards] = useState<ProgramLeaderboard[]>([]);
  const [lbFilter, setLbFilter] = useState<"global" | number>("global");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  const [showSessionModal, setShowSessionModal] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    title: "",
    program_id: 0,
    chapter_from: 1,
    chapter_to: 1,
    code: "",
    difficulty_preset: "sedang" as DifficultyPreset,
    max_rounds: 10,
    question_mode: "auto" as QuestionMode,
  });

  const showToast = useCallback((msg: string, type: "ok" | "err" = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, sRes, gRes, lbRes] = await Promise.all([
        fetch("/api/programs"),
        fetch("/api/chapters"),
        fetch("/api/sessions"),
        fetch("/api/settings"),
        fetch("/api/roblox/leaderboard"),
      ]);
      const [pData, cData, sData, gData, lbData] = await Promise.all([
        pRes.json(),
        cRes.json(),
        sRes.json(),
        gRes.json(),
        lbRes.json(),
      ]);
      const progs: Program[] = (pData.programs || []).filter((p: Program) => p.enable_roblox);
      setPrograms(progs);
      setChapters(
        (cData.chapters || []).filter(
          (c: Chapter) => c.category === "mufrodat" || c.category === "tabirot"
        )
      );
      setSessions(sData.sessions || []);
      setSettings(gData.settings || null);
      setLeaderboard(lbData.leaderboard || []);
      setProgramLeaderboards(lbData.programLeaderboards || []);
      if (progs[0]) {
        setSessionForm((f) => ({ ...f, program_id: f.program_id || progs[0].id }));
      }
    } catch {
      showToast("Gagal memuat data Roblox", "err");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const applyPreset = (preset: Exclude<DifficultyPreset, "custom">) => {
    const p = DIFFICULTY_PRESETS[preset];
    setSettings((cur) =>
      cur
        ? {
            ...cur,
            difficulty_preset: preset,
            correct_tiles_per_round: p.correct_tiles_per_round,
            choices_per_round: p.choices_per_round,
            round_time_seconds: p.round_time_seconds,
            time_decay_per_round: p.time_decay_per_round,
            min_round_time_seconds: p.min_round_time_seconds,
            question_mode: p.question_mode,
          }
        : null
    );
  };

  const saveSettings = async () => {
    if (!settings) return;
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (!res.ok) {
      showToast("Gagal menyimpan pengaturan Roblox", "err");
      return;
    }
    showToast("Pengaturan Roblox tersimpan");
    await loadAll();
  };

  const createSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const presetCfg =
      sessionForm.difficulty_preset !== "custom"
        ? DIFFICULTY_PRESETS[sessionForm.difficulty_preset]
        : DIFFICULTY_PRESETS.sedang;
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...sessionForm,
        correct_tiles_per_round: presetCfg.correct_tiles_per_round,
        choices_per_round: presetCfg.choices_per_round,
        round_time_seconds: presetCfg.round_time_seconds,
        time_decay_per_round: presetCfg.time_decay_per_round,
        min_round_time_seconds: presetCfg.min_round_time_seconds,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal membuat sesi", "err");
      return;
    }
    setShowSessionModal(false);
    setSessionForm((f) => ({ ...f, title: "", code: "" }));
    showToast(`Sesi kustom dibuat (Kode: ${data.session?.code})`);
    await loadAll();
  };

  const deleteSession = async (s: CustomSession) => {
    if (!confirm(`Hapus sesi "${s.title}" (${s.code})?`)) return;
    await fetch(`/api/sessions/${s.id}`, { method: "DELETE" });
    showToast("Sesi dihapus");
    await loadAll();
  };

  const toggleSessionActive = async (s: CustomSession) => {
    await fetch(`/api/sessions/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !s.is_active }),
    });
    await loadAll();
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "https://cms.markazarabiyah.site";

  const visibleLeaderboard =
    lbFilter === "global"
      ? leaderboard
      : programLeaderboards.find((p) => p.programId === lbFilter)?.entries || [];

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

      <div className="rounded-2xl bg-indigo-950/30 border border-indigo-500/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1">
            <Gamepad2 className="w-4 h-4" />
            <span>Halaman Khusus Game Roblox</span>
          </div>
          <h2 className="text-lg font-bold text-white">Arabic Block Rush — Kontrol Arena Roblox</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Roblox otomatis mengambil materi <strong className="text-emerald-300">Mufrodat &amp; Ta’birot</strong>{" "}
            dari <Link href="/" className="underline text-indigo-300">Bank Bersama</Link> ({programs.length}{" "}
            program aktif di Roblox, {chapters.length} bab Mufrodat/Ta’birot). Modul Uslub, Qiroah,
            Nadzom, Shorof, Ilal otomatis dikecualikan dari Roblox.
          </p>
        </div>
        <button
          onClick={() => void loadAll()}
          className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "sesi", label: `Sesi Kustom (${sessions.length})`, icon: KeyRound },
          { id: "kesulitan", label: "Pengaturan Kesulitan", icon: Sliders },
          { id: "peringkat", label: "Peringkat Pemain", icon: Trophy },
          { id: "integrasi", label: "Endpoint API Roblox", icon: Gamepad2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                active
                  ? "bg-indigo-500 border-indigo-400 text-white"
                  : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Sesi Kustom */}
      {tab === "sesi" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Daftar Sesi Kelas Roblox</h3>
            <button
              onClick={() => setShowSessionModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Kode Sesi</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-extrabold text-amber-300 tracking-wider">
                        {s.code}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(s.code);
                          showToast(`Kode ${s.code} disalin`);
                        }}
                        className="p-1 rounded hover:bg-slate-800 text-slate-400"
                        title="Salin kode"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-white mt-0.5">{s.title}</p>
                    <p className="text-xs text-slate-400">
                      {s.program_name} · Bab {s.chapter_from}–{s.chapter_to} ({s.vocab_count ?? 0} item)
                    </p>
                  </div>
                  <button
                    onClick={() => void deleteSession(s)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                  <span className="text-slate-400 capitalize">
                    {s.difficulty_preset} · {s.max_rounds} ronde
                  </span>
                  <button
                    onClick={() => void toggleSessionActive(s)}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      s.is_active
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {s.is_active ? "Aktif" : "Nonaktif"}
                  </button>
                </div>
              </div>
            ))}
            {sessions.length === 0 && (
              <p className="text-xs text-slate-500 col-span-full py-10 text-center">
                Belum ada sesi kustom Roblox.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Pengaturan Kesulitan */}
      {tab === "kesulitan" && settings && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(["mudah", "sedang", "sulit"] as const).map((preset) => {
              const p = DIFFICULTY_PRESETS[preset];
              const active = settings.difficulty_preset === preset;
              return (
                <button
                  key={preset}
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    active
                      ? "bg-indigo-500/20 border-indigo-400"
                      : "bg-slate-950 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <p className="text-sm font-bold text-white">{p.label}</p>
                  <p className="text-xs text-slate-400 mt-1">{p.description}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: "correct_tiles_per_round", label: "Kotak Benar (1–12)", step: 1 },
              { key: "choices_per_round", label: "Pilihan Jawaban (2–4)", step: 1 },
              { key: "round_time_seconds", label: "Waktu Awal Ronde (dtk)", step: 0.5 },
              { key: "time_decay_per_round", label: "Pengurangan Waktu/Ronde", step: 0.1 },
              { key: "min_round_time_seconds", label: "Batas Minimum Waktu (dtk)", step: 0.5 },
              { key: "max_rounds", label: "Maksimal Ronde (3–25)", step: 1 },
              { key: "intermission_seconds", label: "Jeda Antar Ronde (dtk)", step: 1 },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {field.label}
                </label>
                <input
                  type="number"
                  step={field.step}
                  value={Number(settings[field.key as keyof GameSettings] ?? 0)}
                  onChange={(e) =>
                    setSettings((cur) =>
                      cur
                        ? {
                            ...cur,
                            difficulty_preset: "custom",
                            [field.key]: Number(e.target.value),
                          }
                        : null
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Mode Soal</label>
              <select
                value={settings.question_mode}
                onChange={(e) =>
                  setSettings((cur) =>
                    cur ? { ...cur, question_mode: e.target.value as QuestionMode } : null
                  )
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="auto">Auto (Campuran Arab ↔ Arti)</option>
                <option value="ar_to_id">Arab → Arti</option>
                <option value="id_to_ar_hint">Arti → Arab (Hint)</option>
                <option value="id_to_ar_hard">Arti → Arab (Sulit)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => void saveSettings()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Pengaturan Roblox</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Peringkat */}
      {tab === "peringkat" && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setLbFilter("global")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                lbFilter === "global"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              Global
            </button>
            {programLeaderboards.map((pl) => (
              <button
                key={pl.programId}
                onClick={() => setLbFilter(pl.programId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  lbFilter === pl.programId
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                {pl.programName}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Pemain</th>
                  <th className="py-2 pr-3">Peringkat</th>
                  <th className="py-2 pr-3">Poin</th>
                  <th className="py-2 pr-3">Benar</th>
                  <th className="py-2 pr-3">Streak</th>
                  <th className="py-2">Menang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {visibleLeaderboard.map((p, idx) => (
                  <tr key={p.roblox_user_id}>
                    <td className="py-2.5 pr-3 font-bold text-amber-300">{idx + 1}</td>
                    <td className="py-2.5 pr-3">
                      <span className="font-semibold text-white">{p.display_name}</span>
                      <span className="text-slate-500 ml-1.5">@{p.username}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-emerald-300">{p.rank_title}</td>
                    <td className="py-2.5 pr-3 font-bold">{p.rank_points}</td>
                    <td className="py-2.5 pr-3">{p.total_correct}</td>
                    <td className="py-2.5 pr-3">{p.best_streak}</td>
                    <td className="py-2.5">{p.wins}</td>
                  </tr>
                ))}
                {visibleLeaderboard.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      Belum ada data skor pemain Roblox.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Integrasi API Roblox */}
      {tab === "integrasi" && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-4">
          <h3 className="text-sm font-bold text-white">Endpoint JSON untuk Server Roblox</h3>
          <p className="text-xs text-slate-400">
            Endpoint ini hanya mengirim program dengan status <code className="text-indigo-300">Tampil di Roblox</code>{" "}
            aktif dan bab bertipe <code className="text-emerald-300">mufrodat</code> atau{" "}
            <code className="text-amber-300">tabirot</code>.
          </p>
          {[
            { label: "Konfigurasi & Bank Mufrodat/Ta'birot Utama", url: `${origin}/api/roblox/config` },
            { label: "Sesi Kustom berdasarkan Kode", url: `${origin}/api/roblox/sessions/{KODE}` },
            { label: "Kirim Skor Pemain (POST)", url: `${origin}/api/roblox/scores` },
            { label: "Papan Peringkat (GET)", url: `${origin}/api/roblox/leaderboard` },
          ].map((ep) => (
            <div
              key={ep.label}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800"
            >
              <div>
                <p className="text-xs font-semibold text-slate-300">{ep.label}</p>
                <code className="text-xs text-emerald-300 break-all">{ep.url}</code>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(ep.url);
                  showToast("URL disalin");
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal Buat Sesi Kustom */}
      {showSessionModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">Buat Sesi Kustom Roblox</h3>
              <button
                onClick={() => setShowSessionModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={createSession} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Judul Sesi</label>
                <input
                  type="text"
                  required
                  value={sessionForm.title}
                  onChange={(e) => setSessionForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Ujian Mufrodat Kelas A"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Program</label>
                <select
                  value={sessionForm.program_id}
                  onChange={(e) => setSessionForm((f) => ({ ...f, program_id: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Dari Bab</label>
                  <input
                    type="number"
                    min={1}
                    value={sessionForm.chapter_from}
                    onChange={(e) =>
                      setSessionForm((f) => ({ ...f, chapter_from: Number(e.target.value) || 1 }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Sampai Bab</label>
                  <input
                    type="number"
                    min={1}
                    value={sessionForm.chapter_to}
                    onChange={(e) =>
                      setSessionForm((f) => ({ ...f, chapter_to: Number(e.target.value) || 1 }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Kesulitan</label>
                  <select
                    value={sessionForm.difficulty_preset}
                    onChange={(e) =>
                      setSessionForm((f) => ({
                        ...f,
                        difficulty_preset: e.target.value as DifficultyPreset,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="mudah">Mudah</option>
                    <option value="sedang">Sedang</option>
                    <option value="sulit">Sulit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Kode (opsional)
                  </label>
                  <input
                    type="text"
                    value={sessionForm.code}
                    onChange={(e) => setSessionForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="Otomatis"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSessionModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950"
                >
                  Buat Sesi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
