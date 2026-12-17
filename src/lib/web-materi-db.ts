import {
  ensureNeonInitialized,
  getSql,
  isNeonConfigured,
  notifyMufrodatunaCacheInvalidate,
  readLocalStore,
  slugify,
  writeLocalStore,
} from "./db";
import type {
  KalamLevel,
  WebIlalGroup,
  WebIlalRule,
  WebKalamTheme,
  WebNadzomChapter,
  WebNadzomVerse,
  WebQiroahReadingTarget,
  WebQiroahRelation,
  WebQiroahSpan,
  WebQiroahText,
  WebShorofChapter,
  WebShorofMauzun,
} from "./types";

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return raw as T;
}

// ==================== QIROAH (PER PROGRAM) ====================
export async function listWebQiroahTexts(programId?: number): Promise<WebQiroahText[]> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const list = store.webQiroahTexts || [];
    return (programId ? list.filter((t) => t.program_id === programId) : list).sort(
      (a, b) => a.program_id - b.program_id || a.urutan - b.urutan || a.id - b.id
    );
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = programId
    ? await sql`SELECT * FROM web_qiroah_texts WHERE program_id = ${programId} ORDER BY urutan ASC, id ASC`
    : await sql`SELECT * FROM web_qiroah_texts ORDER BY program_id ASC, urutan ASC, id ASC`;
  return rows.map((r) => ({
    id: Number(r.id),
    program_id: Number(r.program_id),
    judul: String(r.judul),
    teks: String(r.teks),
    bab: String(r.bab ?? "Materi"),
    urutan: Number(r.urutan ?? 0),
    versi: Number(r.versi ?? 1),
    spans: parseJson<WebQiroahSpan[]>(r.spans, []),
    relations: parseJson<WebQiroahRelation[]>(r.relations, []),
    reading_revision: Number(r.reading_revision ?? 0),
    reading_source_version: Number(r.reading_source_version ?? 0),
    reading_targets: parseJson<WebQiroahReadingTarget[]>(r.reading_targets, []),
  }));
}

export async function saveWebQiroahText(input: {
  id?: number;
  program_id: number;
  judul: string;
  teks: string;
  bab?: string;
  urutan?: number;
  spans?: WebQiroahSpan[];
  relations?: WebQiroahRelation[];
  reading_targets?: WebQiroahReadingTarget[];
}): Promise<WebQiroahText> {
  const judul = String(input.judul || "").trim();
  const teks = String(input.teks || "").trim();
  if (!judul || !teks) throw new Error("Judul dan teks Arab Qiroah wajib diisi.");
  const bab = String(input.bab || "Materi").trim() || "Materi";
  const urutan = Number(input.urutan ?? 0) || 0;
  const spans = Array.isArray(input.spans) ? input.spans : [];
  const relations = Array.isArray(input.relations) ? input.relations : [];
  const readingTargets = Array.isArray(input.reading_targets) ? input.reading_targets : [];

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    if (!store.webQiroahTexts) store.webQiroahTexts = [];
    if (input.id) {
      const idx = store.webQiroahTexts.findIndex((t) => t.id === input.id);
      if (idx === -1) throw new Error("Teks Qiroah tidak ditemukan.");
      const prev = store.webQiroahTexts[idx];
      const nextVersi = prev.teks !== teks ? prev.versi + 1 : prev.versi;
      const updated: WebQiroahText = {
        ...prev,
        program_id: Number(input.program_id),
        judul,
        teks,
        bab,
        urutan,
        versi: nextVersi,
        spans,
        relations,
        reading_revision: prev.reading_revision + (input.reading_targets ? 1 : 0),
        reading_source_version: nextVersi,
        reading_targets: input.reading_targets ? readingTargets : prev.reading_targets,
      };
      store.webQiroahTexts[idx] = updated;
      writeLocalStore(store);
      void notifyMufrodatunaCacheInvalidate();
      return updated;
    }
    const created: WebQiroahText = {
      id: (store.nextQiroahId = (store.nextQiroahId || 1) + 1) - 1,
      program_id: Number(input.program_id),
      judul,
      teks,
      bab,
      urutan,
      versi: 1,
      spans,
      relations,
      reading_revision: readingTargets.length > 0 ? 1 : 0,
      reading_source_version: 1,
      reading_targets: readingTargets,
    };
    store.webQiroahTexts.push(created);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return created;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  if (input.id) {
    const curRows = await sql`SELECT * FROM web_qiroah_texts WHERE id = ${input.id}`;
    if (curRows.length === 0) throw new Error("Teks Qiroah tidak ditemukan.");
    const cur = curRows[0];
    const nextVersi = String(cur.teks) !== teks ? Number(cur.versi ?? 1) + 1 : Number(cur.versi ?? 1);
    const nextReadingTargets =
      input.reading_targets !== undefined
        ? readingTargets
        : parseJson<WebQiroahReadingTarget[]>(cur.reading_targets, []);
    const nextReadingRev =
      Number(cur.reading_revision ?? 0) + (input.reading_targets !== undefined ? 1 : 0);

    const rows = await sql`
      UPDATE web_qiroah_texts
      SET program_id = ${Number(input.program_id)},
          judul = ${judul},
          teks = ${teks},
          bab = ${bab},
          urutan = ${urutan},
          versi = ${nextVersi},
          spans = ${JSON.stringify(spans)}::jsonb,
          relations = ${JSON.stringify(relations)}::jsonb,
          reading_revision = ${nextReadingRev},
          reading_source_version = ${nextVersi},
          reading_targets = ${JSON.stringify(nextReadingTargets)}::jsonb,
          updated_at = NOW()
      WHERE id = ${input.id}
      RETURNING *
    `;
    const r = rows[0];
    void notifyMufrodatunaCacheInvalidate();
    return {
      id: Number(r.id),
      program_id: Number(r.program_id),
      judul: String(r.judul),
      teks: String(r.teks),
      bab: String(r.bab),
      urutan: Number(r.urutan),
      versi: Number(r.versi),
      spans: parseJson<WebQiroahSpan[]>(r.spans, []),
      relations: parseJson<WebQiroahRelation[]>(r.relations, []),
      reading_revision: Number(r.reading_revision),
      reading_source_version: Number(r.reading_source_version),
      reading_targets: parseJson<WebQiroahReadingTarget[]>(r.reading_targets, []),
    };
  }

  const rows = await sql`
    INSERT INTO web_qiroah_texts (
      program_id, judul, teks, bab, urutan, versi, spans, relations,
      reading_revision, reading_source_version, reading_targets
    )
    VALUES (
      ${Number(input.program_id)}, ${judul}, ${teks}, ${bab}, ${urutan}, 1,
      ${JSON.stringify(spans)}::jsonb, ${JSON.stringify(relations)}::jsonb,
      ${readingTargets.length > 0 ? 1 : 0}, 1, ${JSON.stringify(readingTargets)}::jsonb
    )
    RETURNING *
  `;
  const r = rows[0];
  void notifyMufrodatunaCacheInvalidate();
  return {
    id: Number(r.id),
    program_id: Number(r.program_id),
    judul: String(r.judul),
    teks: String(r.teks),
    bab: String(r.bab),
    urutan: Number(r.urutan),
    versi: Number(r.versi),
    spans: parseJson<WebQiroahSpan[]>(r.spans, []),
    relations: parseJson<WebQiroahRelation[]>(r.relations, []),
    reading_revision: Number(r.reading_revision),
    reading_source_version: Number(r.reading_source_version),
    reading_targets: parseJson<WebQiroahReadingTarget[]>(r.reading_targets, []),
  };
}

export async function deleteWebQiroahText(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const before = (store.webQiroahTexts || []).length;
    store.webQiroahTexts = (store.webQiroahTexts || []).filter((t) => t.id !== id);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return store.webQiroahTexts.length < before;
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = await sql`DELETE FROM web_qiroah_texts WHERE id = ${id} RETURNING id`;
  void notifyMufrodatunaCacheInvalidate();
  return rows.length > 0;
}

// ==================== NADZOM (PER PROGRAM) ====================
export async function listWebNadzomChapters(programId?: number): Promise<WebNadzomChapter[]> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const list = store.webNadzomChapters || [];
    return (programId ? list.filter((c) => c.program_id === programId) : list)
      .map((c) => ({
        ...c,
        verses: [...(c.verses || [])].sort((a, b) => a.number - b.number || a.id.localeCompare(b.id)),
      }))
      .sort((a, b) => a.program_id - b.program_id || a.position - b.position || a.id.localeCompare(b.id));
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const chapters = programId
    ? await sql`SELECT * FROM web_nadzom_chapters WHERE program_id = ${programId} ORDER BY position ASC, id ASC`
    : await sql`SELECT * FROM web_nadzom_chapters ORDER BY program_id ASC, position ASC, id ASC`;
  const verses = await sql`SELECT * FROM web_nadzom_verses ORDER BY number ASC, id ASC`;
  const byChapter = new Map<string, WebNadzomVerse[]>();
  for (const v of verses) {
    const cid = String(v.chapter_id);
    const arr = byChapter.get(cid) || [];
    arr.push({
      id: String(v.id),
      chapter_id: cid,
      number: Number(v.number),
      arabic: String(v.arabic),
      translation: String(v.translation ?? ""),
      lines: parseJson<string[]>(v.lines, []),
    });
    byChapter.set(cid, arr);
  }
  return chapters.map((c) => ({
    id: String(c.id),
    program_id: Number(c.program_id),
    title: String(c.title),
    position: Number(c.position ?? 0),
    verses: byChapter.get(String(c.id)) || [],
  }));
}

export async function saveWebNadzomChapter(input: {
  id?: string;
  program_id: number;
  title: string;
  position?: number;
}): Promise<WebNadzomChapter> {
  const title = String(input.title || "").trim();
  if (!title) throw new Error("Judul bab Nadzom wajib diisi.");
  const id = input.id?.trim() || `p${input.program_id}-${slugify(title)}-${Date.now().toString(36)}`;
  const position = Number(input.position ?? 0) || 0;

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    if (!store.webNadzomChapters) store.webNadzomChapters = [];
    const idx = store.webNadzomChapters.findIndex((c) => c.id === id);
    if (idx >= 0) {
      store.webNadzomChapters[idx] = { ...store.webNadzomChapters[idx], title, position };
      writeLocalStore(store);
      void notifyMufrodatunaCacheInvalidate();
      return store.webNadzomChapters[idx];
    }
    const created: WebNadzomChapter = {
      id,
      program_id: Number(input.program_id),
      title,
      position,
      verses: [],
    };
    store.webNadzomChapters.push(created);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return created;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  await sql`
    INSERT INTO web_nadzom_chapters (id, program_id, title, position)
    VALUES (${id}, ${Number(input.program_id)}, ${title}, ${position})
    ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, position = EXCLUDED.position
  `;
  void notifyMufrodatunaCacheInvalidate();
  const list = await listWebNadzomChapters(Number(input.program_id));
  return list.find((c) => c.id === id) || { id, program_id: Number(input.program_id), title, position, verses: [] };
}

export async function deleteWebNadzomChapter(id: string): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const before = (store.webNadzomChapters || []).length;
    store.webNadzomChapters = (store.webNadzomChapters || []).filter((c) => c.id !== id);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return store.webNadzomChapters.length < before;
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = await sql`DELETE FROM web_nadzom_chapters WHERE id = ${id} RETURNING id`;
  void notifyMufrodatunaCacheInvalidate();
  return rows.length > 0;
}

export async function saveWebNadzomVerse(input: {
  id?: string;
  chapter_id: string;
  number: number;
  arabic: string;
  translation?: string;
  lines?: string[];
}): Promise<WebNadzomVerse> {
  const arabic = String(input.arabic || "").trim();
  if (!arabic) throw new Error("Teks Arab bait Nadzom wajib diisi.");
  const num = Math.max(1, Math.floor(Number(input.number || 1)));
  const translation = String(input.translation || "").trim();
  const rawLines =
    Array.isArray(input.lines) && input.lines.length >= 2
      ? input.lines.map((l) => String(l || "").trim()).filter(Boolean)
      : arabic.split(/\s*(?:\n|\/|\|\||•|ـ{3,}|\s{2,})\s*/).filter(Boolean);
  const lines = rawLines.length >= 2 ? rawLines.slice(0, 2) : [arabic, ""];
  const id = input.id?.trim() || `${input.chapter_id}-${num}`;

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const ch = (store.webNadzomChapters || []).find((c) => c.id === input.chapter_id);
    if (!ch) throw new Error("Bab Nadzom tidak ditemukan.");
    const verse: WebNadzomVerse = { id, chapter_id: input.chapter_id, number: num, arabic, translation, lines };
    const idx = ch.verses.findIndex((v) => v.id === id);
    if (idx >= 0) ch.verses[idx] = verse;
    else ch.verses.push(verse);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return verse;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  await sql`
    INSERT INTO web_nadzom_verses (id, chapter_id, number, arabic, translation, lines)
    VALUES (${id}, ${input.chapter_id}, ${num}, ${arabic}, ${translation}, ${JSON.stringify(lines)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET
      chapter_id = EXCLUDED.chapter_id,
      number = EXCLUDED.number,
      arabic = EXCLUDED.arabic,
      translation = EXCLUDED.translation,
      lines = EXCLUDED.lines
  `;
  void notifyMufrodatunaCacheInvalidate();
  return { id, chapter_id: input.chapter_id, number: num, arabic, translation, lines };
}

export async function deleteWebNadzomVerse(id: string): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    let removed = false;
    for (const ch of store.webNadzomChapters || []) {
      const before = ch.verses.length;
      ch.verses = ch.verses.filter((v) => v.id !== id);
      if (ch.verses.length < before) removed = true;
    }
    if (removed) {
      writeLocalStore(store);
      void notifyMufrodatunaCacheInvalidate();
    }
    return removed;
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = await sql`DELETE FROM web_nadzom_verses WHERE id = ${id} RETURNING id`;
  void notifyMufrodatunaCacheInvalidate();
  return rows.length > 0;
}

// ==================== SHOROF (PER PROGRAM) ====================
export async function listWebShorofChapters(programId?: number): Promise<WebShorofChapter[]> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const list = store.webShorofChapters || [];
    return (programId ? list.filter((c) => c.program_id === programId) : list)
      .map((c) => ({
        ...c,
        mauzuns: [...(c.mauzuns || [])].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id)),
      }))
      .sort((a, b) => a.program_id - b.program_id || a.number - b.number || a.id.localeCompare(b.id));
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const chapters = programId
    ? await sql`SELECT * FROM web_shorof_chapters WHERE program_id = ${programId} ORDER BY number ASC, id ASC`
    : await sql`SELECT * FROM web_shorof_chapters ORDER BY program_id ASC, number ASC, id ASC`;
  const mauzuns = await sql`SELECT * FROM web_shorof_mauzuns ORDER BY position ASC, id ASC`;
  const byChapter = new Map<string, WebShorofMauzun[]>();
  for (const m of mauzuns) {
    const cid = String(m.chapter_id);
    const arr = byChapter.get(cid) || [];
    arr.push({
      id: String(m.id),
      chapter_id: cid,
      title: String(m.title),
      base: String(m.base ?? ""),
      forms: parseJson<Record<string, string>>(m.forms, {}),
      position: Number(m.position ?? 0),
    });
    byChapter.set(cid, arr);
  }
  return chapters.map((c) => ({
    id: String(c.id),
    program_id: Number(c.program_id),
    number: Number(c.number),
    title: String(c.title),
    pattern: String(c.pattern ?? ""),
    representative: String(c.representative ?? ""),
    source: String(c.source ?? ""),
    shighat: parseJson<string[]>(c.shighat, []),
    columnHeaders: parseJson<string[]>(c.column_headers, []),
    mauzuns: byChapter.get(String(c.id)) || [],
  }));
}

export async function saveWebShorofChapter(input: {
  id?: string;
  program_id: number;
  number: number;
  title: string;
  pattern?: string;
  representative?: string;
  source?: string;
  shighat: string[];
  columnHeaders?: string[];
}): Promise<WebShorofChapter> {
  const title = String(input.title || "").trim();
  if (!title) throw new Error("Judul bab Shorof wajib diisi.");
  const id = input.id?.trim() || `p${input.program_id}-shorof-${input.number}-${slugify(title)}`;
  const shighat = Array.isArray(input.shighat) && input.shighat.length > 0 ? input.shighat : ["madhi", "mudhari", "masdar", "fail", "maful", "amr", "nahi"];
  const columnHeaders = Array.isArray(input.columnHeaders) && input.columnHeaders.length === shighat.length ? input.columnHeaders : shighat;

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    if (!store.webShorofChapters) store.webShorofChapters = [];
    const idx = store.webShorofChapters.findIndex((c) => c.id === id);
    const baseObj: WebShorofChapter = {
      id,
      program_id: Number(input.program_id),
      number: Number(input.number || 1),
      title,
      pattern: String(input.pattern || ""),
      representative: String(input.representative || ""),
      source: String(input.source || ""),
      shighat,
      columnHeaders,
      mauzuns: idx >= 0 ? store.webShorofChapters[idx].mauzuns : [],
    };
    if (idx >= 0) store.webShorofChapters[idx] = baseObj;
    else store.webShorofChapters.push(baseObj);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return baseObj;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  await sql`
    INSERT INTO web_shorof_chapters (id, program_id, number, title, pattern, representative, source, shighat, column_headers)
    VALUES (
      ${id}, ${Number(input.program_id)}, ${Number(input.number || 1)}, ${title},
      ${String(input.pattern || "")}, ${String(input.representative || "")}, ${String(input.source || "")},
      ${JSON.stringify(shighat)}::jsonb, ${JSON.stringify(columnHeaders)}::jsonb
    )
    ON CONFLICT (id) DO UPDATE SET
      number = EXCLUDED.number,
      title = EXCLUDED.title,
      pattern = EXCLUDED.pattern,
      representative = EXCLUDED.representative,
      source = EXCLUDED.source,
      shighat = EXCLUDED.shighat,
      column_headers = EXCLUDED.column_headers
  `;
  void notifyMufrodatunaCacheInvalidate();
  const list = await listWebShorofChapters(Number(input.program_id));
  return list.find((c) => c.id === id)!;
}

export async function deleteWebShorofChapter(id: string): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const before = (store.webShorofChapters || []).length;
    store.webShorofChapters = (store.webShorofChapters || []).filter((c) => c.id !== id);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return store.webShorofChapters.length < before;
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = await sql`DELETE FROM web_shorof_chapters WHERE id = ${id} RETURNING id`;
  void notifyMufrodatunaCacheInvalidate();
  return rows.length > 0;
}

export async function saveWebShorofMauzun(input: {
  id?: string;
  chapter_id: string;
  title: string;
  base?: string;
  forms: Record<string, string>;
  position?: number;
}): Promise<WebShorofMauzun> {
  const title = String(input.title || "").trim();
  if (!title) throw new Error("Judul mauzun wajib diisi.");
  const id = input.id?.trim() || `${input.chapter_id}-${slugify(title)}-${Date.now().toString(36)}`;
  const forms = input.forms || {};
  const base = String(input.base || Object.values(forms)[0] || "").trim();
  const position = Number(input.position ?? 0) || 0;

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const ch = (store.webShorofChapters || []).find((c) => c.id === input.chapter_id);
    if (!ch) throw new Error("Bab Tasrif tidak ditemukan.");
    const m: WebShorofMauzun = { id, chapter_id: input.chapter_id, title, base, forms, position };
    const idx = ch.mauzuns.findIndex((x) => x.id === id);
    if (idx >= 0) ch.mauzuns[idx] = m;
    else ch.mauzuns.push(m);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return m;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  await sql`
    INSERT INTO web_shorof_mauzuns (id, chapter_id, title, base, forms, position)
    VALUES (${id}, ${input.chapter_id}, ${title}, ${base}, ${JSON.stringify(forms)}::jsonb, ${position})
    ON CONFLICT (id) DO UPDATE SET
      chapter_id = EXCLUDED.chapter_id,
      title = EXCLUDED.title,
      base = EXCLUDED.base,
      forms = EXCLUDED.forms,
      position = EXCLUDED.position
  `;
  void notifyMufrodatunaCacheInvalidate();
  return { id, chapter_id: input.chapter_id, title, base, forms, position };
}

export async function deleteWebShorofMauzun(id: string): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    let removed = false;
    for (const ch of store.webShorofChapters || []) {
      const before = ch.mauzuns.length;
      ch.mauzuns = ch.mauzuns.filter((m) => m.id !== id);
      if (ch.mauzuns.length < before) removed = true;
    }
    if (removed) {
      writeLocalStore(store);
      void notifyMufrodatunaCacheInvalidate();
    }
    return removed;
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = await sql`DELETE FROM web_shorof_mauzuns WHERE id = ${id} RETURNING id`;
  void notifyMufrodatunaCacheInvalidate();
  return rows.length > 0;
}

// ==================== ILAL (PER PROGRAM) ====================
export async function listWebIlalData(programId?: number): Promise<{
  groups: WebIlalGroup[];
  rules: WebIlalRule[];
}> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const groups = (store.webIlalGroups || [])
      .filter((g) => !programId || g.program_id === programId)
      .sort((a, b) => a.program_id - b.program_id || a.position - b.position || a.id.localeCompare(b.id));
    const rules = (store.webIlalRules || [])
      .filter((r) => !programId || r.program_id === programId)
      .sort((a, b) => a.program_id - b.program_id || a.rule_number - b.rule_number || a.id - b.id);
    return { groups, rules };
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const groupRows = programId
    ? await sql`SELECT * FROM web_ilal_groups WHERE program_id = ${programId} ORDER BY position ASC, id ASC`
    : await sql`SELECT * FROM web_ilal_groups ORDER BY program_id ASC, position ASC, id ASC`;
  const ruleRows = programId
    ? await sql`SELECT * FROM web_ilal_rules WHERE program_id = ${programId} ORDER BY rule_number ASC, id ASC`
    : await sql`SELECT * FROM web_ilal_rules ORDER BY program_id ASC, rule_number ASC, id ASC`;

  return {
    groups: groupRows.map((g) => ({
      id: String(g.id),
      program_id: Number(g.program_id),
      title: String(g.title),
      range: String(g.range ?? ""),
      description: String(g.description ?? ""),
      position: Number(g.position ?? 0),
    })),
    rules: ruleRows.map((r) => ({
      id: Number(r.id),
      program_id: Number(r.program_id),
      rule_number: Number(r.rule_number),
      group_id: String(r.group_id),
      title: String(r.title),
      summary: String(r.summary ?? ""),
      condition: String(r.condition ?? ""),
      change: String(r.change ?? ""),
      outcome: String(r.outcome ?? ""),
      process: parseJson<string[]>(r.process, []),
      diagram: parseJson<Record<string, unknown>>(r.diagram, {}),
      notes: parseJson<string[]>(r.notes, []),
      sourcePages: parseJson<number[]>(r.source_pages, []),
      simulation: parseJson<Record<string, unknown>>(r.simulation, {}),
    })),
  };
}

export async function saveWebIlalGroup(input: {
  id?: string;
  program_id: number;
  title: string;
  range?: string;
  description?: string;
  position?: number;
}): Promise<WebIlalGroup> {
  const title = String(input.title || "").trim();
  if (!title) throw new Error("Judul grup I'lal wajib diisi.");
  const id = input.id?.trim() || `p${input.program_id}-ilal-${slugify(title)}`;
  const group: WebIlalGroup = {
    id,
    program_id: Number(input.program_id),
    title,
    range: String(input.range || "").trim(),
    description: String(input.description || "").trim(),
    position: Number(input.position ?? 0) || 0,
  };

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    if (!store.webIlalGroups) store.webIlalGroups = [];
    const idx = store.webIlalGroups.findIndex((g) => g.id === id);
    if (idx >= 0) store.webIlalGroups[idx] = group;
    else store.webIlalGroups.push(group);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return group;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  await sql`
    INSERT INTO web_ilal_groups (id, program_id, title, range, description, position)
    VALUES (${group.id}, ${group.program_id}, ${group.title}, ${group.range}, ${group.description}, ${group.position})
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      range = EXCLUDED.range,
      description = EXCLUDED.description,
      position = EXCLUDED.position
  `;
  void notifyMufrodatunaCacheInvalidate();
  return group;
}

export async function saveWebIlalRule(input: {
  id?: number;
  program_id: number;
  rule_number?: number;
  group_id: string;
  title: string;
  summary?: string;
  condition?: string;
  change?: string;
  outcome?: string;
  process?: string[];
  diagram?: Record<string, unknown>;
  notes?: string[];
  sourcePages?: number[];
  simulation?: Record<string, unknown>;
}): Promise<WebIlalRule> {
  const title = String(input.title || "").trim();
  if (!title) throw new Error("Judul kaidah I'lal wajib diisi.");
  const ruleNumber = Math.max(1, Math.floor(Number(input.rule_number || 1)));
  const processArr = Array.isArray(input.process) ? input.process : [];
  const diagram = input.diagram || {};
  const notes = Array.isArray(input.notes) ? input.notes : [];
  const sourcePages = Array.isArray(input.sourcePages) ? input.sourcePages : [];
  const simulation = input.simulation || {};

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    if (!store.webIlalRules) store.webIlalRules = [];
    if (input.id) {
      const idx = store.webIlalRules.findIndex((r) => r.id === input.id);
      if (idx === -1) throw new Error("Kaidah I'lal tidak ditemukan.");
      const updated: WebIlalRule = {
        id: input.id,
        program_id: Number(input.program_id),
        rule_number: ruleNumber,
        group_id: input.group_id,
        title,
        summary: String(input.summary || ""),
        condition: String(input.condition || ""),
        change: String(input.change || ""),
        outcome: String(input.outcome || ""),
        process: processArr,
        diagram,
        notes,
        sourcePages,
        simulation,
      };
      store.webIlalRules[idx] = updated;
      writeLocalStore(store);
      void notifyMufrodatunaCacheInvalidate();
      return updated;
    }
    const created: WebIlalRule = {
      id: (store.nextIlalRuleId = (store.nextIlalRuleId || 1) + 1) - 1,
      program_id: Number(input.program_id),
      rule_number: ruleNumber,
      group_id: input.group_id,
      title,
      summary: String(input.summary || ""),
      condition: String(input.condition || ""),
      change: String(input.change || ""),
      outcome: String(input.outcome || ""),
      process: processArr,
      diagram,
      notes,
      sourcePages,
      simulation,
    };
    store.webIlalRules.push(created);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return created;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  if (input.id) {
    const rows = await sql`
      UPDATE web_ilal_rules
      SET program_id = ${Number(input.program_id)},
          rule_number = ${ruleNumber},
          group_id = ${input.group_id},
          title = ${title},
          summary = ${String(input.summary || "")},
          condition = ${String(input.condition || "")},
          change = ${String(input.change || "")},
          outcome = ${String(input.outcome || "")},
          process = ${JSON.stringify(processArr)}::jsonb,
          diagram = ${JSON.stringify(diagram)}::jsonb,
          notes = ${JSON.stringify(notes)}::jsonb,
          source_pages = ${JSON.stringify(sourcePages)}::jsonb,
          simulation = ${JSON.stringify(simulation)}::jsonb
      WHERE id = ${input.id}
      RETURNING *
    `;
    if (rows.length === 0) throw new Error("Kaidah I'lal tidak ditemukan.");
    const r = rows[0];
    void notifyMufrodatunaCacheInvalidate();
    return {
      id: Number(r.id),
      program_id: Number(r.program_id),
      rule_number: Number(r.rule_number),
      group_id: String(r.group_id),
      title: String(r.title),
      summary: String(r.summary ?? ""),
      condition: String(r.condition ?? ""),
      change: String(r.change ?? ""),
      outcome: String(r.outcome ?? ""),
      process: parseJson<string[]>(r.process, []),
      diagram: parseJson<Record<string, unknown>>(r.diagram, {}),
      notes: parseJson<string[]>(r.notes, []),
      sourcePages: parseJson<number[]>(r.source_pages, []),
      simulation: parseJson<Record<string, unknown>>(r.simulation, {}),
    };
  }

  const rows = await sql`
    INSERT INTO web_ilal_rules (
      program_id, rule_number, group_id, title, summary, condition, change, outcome,
      process, diagram, notes, source_pages, simulation
    )
    VALUES (
      ${Number(input.program_id)}, ${ruleNumber}, ${input.group_id}, ${title},
      ${String(input.summary || "")}, ${String(input.condition || "")},
      ${String(input.change || "")}, ${String(input.outcome || "")},
      ${JSON.stringify(processArr)}::jsonb, ${JSON.stringify(diagram)}::jsonb,
      ${JSON.stringify(notes)}::jsonb, ${JSON.stringify(sourcePages)}::jsonb,
      ${JSON.stringify(simulation)}::jsonb
    )
    RETURNING *
  `;
  const r = rows[0];
  void notifyMufrodatunaCacheInvalidate();
  return {
    id: Number(r.id),
    program_id: Number(r.program_id),
    rule_number: Number(r.rule_number),
    group_id: String(r.group_id),
    title: String(r.title),
    summary: String(r.summary ?? ""),
    condition: String(r.condition ?? ""),
    change: String(r.change ?? ""),
    outcome: String(r.outcome ?? ""),
    process: parseJson<string[]>(r.process, []),
    diagram: parseJson<Record<string, unknown>>(r.diagram, {}),
    notes: parseJson<string[]>(r.notes, []),
    sourcePages: parseJson<number[]>(r.source_pages, []),
    simulation: parseJson<Record<string, unknown>>(r.simulation, {}),
  };
}

export async function deleteWebIlalRule(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const before = (store.webIlalRules || []).length;
    store.webIlalRules = (store.webIlalRules || []).filter((r) => r.id !== id);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return store.webIlalRules.length < before;
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = await sql`DELETE FROM web_ilal_rules WHERE id = ${id} RETURNING id`;
  void notifyMufrodatunaCacheInvalidate();
  return rows.length > 0;
}

// ==================== KALAM THEMES (PER PROGRAM) ====================
function normalizeKalamLevel(raw: unknown): KalamLevel {
  if (raw === "menengah" || raw === "lanjutan") return raw;
  return "pemula";
}

export async function listWebKalamThemes(programId?: number): Promise<WebKalamTheme[]> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const list = store.webKalamThemes || [];
    return (programId ? list.filter((t) => t.program_id === programId) : list).sort(
      (a, b) => a.program_id - b.program_id || a.sort_order - b.sort_order || a.id - b.id
    );
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = programId
    ? await sql`SELECT * FROM web_kalam_themes WHERE program_id = ${programId} ORDER BY sort_order ASC, id ASC`
    : await sql`SELECT * FROM web_kalam_themes ORDER BY program_id ASC, sort_order ASC, id ASC`;
  return rows.map((r) => ({
    id: Number(r.id),
    program_id: Number(r.program_id),
    title: String(r.title),
    title_arab: String(r.title_arab ?? ""),
    description: String(r.description ?? ""),
    role_ai: String(r.role_ai ?? ""),
    role_santri: String(r.role_santri ?? ""),
    level: normalizeKalamLevel(r.level),
    target_vocab: String(r.target_vocab ?? ""),
    custom_instruction: String(r.custom_instruction ?? ""),
    sort_order: Number(r.sort_order ?? 0),
    is_active: Boolean(r.is_active ?? true),
  }));
}

export async function saveWebKalamTheme(input: {
  id?: number;
  program_id: number;
  title: string;
  title_arab?: string;
  description?: string;
  role_ai?: string;
  role_santri?: string;
  level?: KalamLevel;
  target_vocab?: string;
  custom_instruction?: string;
  sort_order?: number;
  is_active?: boolean;
}): Promise<WebKalamTheme> {
  const title = String(input.title || "").trim();
  if (!title) throw new Error("Judul tema Kalam wajib diisi.");
  const titleArab = String(input.title_arab || "").trim();
  const description = String(input.description || "").trim();
  const roleAi = String(input.role_ai || "").trim();
  const roleSantri = String(input.role_santri || "").trim();
  const level = normalizeKalamLevel(input.level);
  const targetVocab = String(input.target_vocab || "").trim();
  const customInstruction = String(input.custom_instruction || "").trim();
  const sortOrder = Number(input.sort_order ?? 0) || 0;
  const isActive = input.is_active !== undefined ? Boolean(input.is_active) : true;

  if (!isNeonConfigured()) {
    const store = readLocalStore();
    if (!store.webKalamThemes) store.webKalamThemes = [];
    if (input.id) {
      const idx = store.webKalamThemes.findIndex((t) => t.id === input.id);
      if (idx === -1) throw new Error("Tema Kalam tidak ditemukan.");
      const updated: WebKalamTheme = {
        id: input.id,
        program_id: Number(input.program_id),
        title,
        title_arab: titleArab,
        description,
        role_ai: roleAi,
        role_santri: roleSantri,
        level,
        target_vocab: targetVocab,
        custom_instruction: customInstruction,
        sort_order: sortOrder,
        is_active: isActive,
      };
      store.webKalamThemes[idx] = updated;
      writeLocalStore(store);
      void notifyMufrodatunaCacheInvalidate();
      return updated;
    }
    const created: WebKalamTheme = {
      id: (store.nextKalamThemeId = (store.nextKalamThemeId || 1) + 1) - 1,
      program_id: Number(input.program_id),
      title,
      title_arab: titleArab,
      description,
      role_ai: roleAi,
      role_santri: roleSantri,
      level,
      target_vocab: targetVocab,
      custom_instruction: customInstruction,
      sort_order: sortOrder,
      is_active: isActive,
    };
    store.webKalamThemes.push(created);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return created;
  }

  await ensureNeonInitialized();
  const sql = getSql();
  if (input.id) {
    const rows = await sql`
      UPDATE web_kalam_themes
      SET program_id = ${Number(input.program_id)},
          title = ${title},
          title_arab = ${titleArab},
          description = ${description},
          role_ai = ${roleAi},
          role_santri = ${roleSantri},
          level = ${level},
          target_vocab = ${targetVocab},
          custom_instruction = ${customInstruction},
          sort_order = ${sortOrder},
          is_active = ${isActive}
      WHERE id = ${input.id}
      RETURNING *
    `;
    if (rows.length === 0) throw new Error("Tema Kalam tidak ditemukan.");
    const r = rows[0];
    void notifyMufrodatunaCacheInvalidate();
    return {
      id: Number(r.id),
      program_id: Number(r.program_id),
      title: String(r.title),
      title_arab: String(r.title_arab ?? ""),
      description: String(r.description ?? ""),
      role_ai: String(r.role_ai ?? ""),
      role_santri: String(r.role_santri ?? ""),
      level: normalizeKalamLevel(r.level),
      target_vocab: String(r.target_vocab ?? ""),
      custom_instruction: String(r.custom_instruction ?? ""),
      sort_order: Number(r.sort_order ?? 0),
      is_active: Boolean(r.is_active),
    };
  }

  const rows = await sql`
    INSERT INTO web_kalam_themes (
      program_id, title, title_arab, description, role_ai, role_santri,
      level, target_vocab, custom_instruction, sort_order, is_active
    )
    VALUES (
      ${Number(input.program_id)}, ${title}, ${titleArab}, ${description},
      ${roleAi}, ${roleSantri}, ${level}, ${targetVocab}, ${customInstruction},
      ${sortOrder}, ${isActive}
    )
    RETURNING *
  `;
  const r = rows[0];
  void notifyMufrodatunaCacheInvalidate();
  return {
    id: Number(r.id),
    program_id: Number(r.program_id),
    title: String(r.title),
    title_arab: String(r.title_arab ?? ""),
    description: String(r.description ?? ""),
    role_ai: String(r.role_ai ?? ""),
    role_santri: String(r.role_santri ?? ""),
    level: normalizeKalamLevel(r.level),
    target_vocab: String(r.target_vocab ?? ""),
    custom_instruction: String(r.custom_instruction ?? ""),
    sort_order: Number(r.sort_order ?? 0),
    is_active: Boolean(r.is_active),
  };
}

export async function deleteWebKalamTheme(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readLocalStore();
    const before = (store.webKalamThemes || []).length;
    store.webKalamThemes = (store.webKalamThemes || []).filter((t) => t.id !== id);
    writeLocalStore(store);
    void notifyMufrodatunaCacheInvalidate();
    return store.webKalamThemes.length < before;
  }
  await ensureNeonInitialized();
  const sql = getSql();
  const rows = await sql`DELETE FROM web_kalam_themes WHERE id = ${id} RETURNING id`;
  void notifyMufrodatunaCacheInvalidate();
  return rows.length > 0;
}
