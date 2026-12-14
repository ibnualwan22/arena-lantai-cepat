import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import {
  deleteWebIlalRule,
  listWebIlalData,
  saveWebIlalGroup,
  saveWebIlalRule,
} from "@/lib/web-materi-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const pid = Number(new URL(req.url).searchParams.get("programId") || 0) || undefined;
    const data = await listWebIlalData(pid);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal memuat I'lal" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    if (body?.kind === "group") {
      const group = await saveWebIlalGroup({
        id: body.id,
        program_id: Number(body.program_id),
        title: body.title,
        range: body.range,
        description: body.description,
        position: body.position,
      });
      return NextResponse.json({ group });
    }
    const rule = await saveWebIlalRule({
      id: body.id ? Number(body.id) : undefined,
      program_id: Number(body.program_id),
      rule_number: Number(body.rule_number || 1),
      group_id: String(body.group_id),
      title: body.title,
      summary: body.summary,
      condition: body.condition,
      change: body.change,
      outcome: body.outcome,
      process: body.process,
      diagram: body.diagram,
      notes: body.notes,
      sourcePages: body.sourcePages,
      simulation: body.simulation,
    });
    return NextResponse.json({ rule });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan I'lal" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const id = Number(new URL(req.url).searchParams.get("id") || 0);
    if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    const deleted = await deleteWebIlalRule(id);
    if (!deleted) return NextResponse.json({ error: "Kaidah tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menghapus I'lal" }, { status: 500 });
  }
}
