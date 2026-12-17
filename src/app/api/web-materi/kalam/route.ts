import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { deleteWebKalamTheme, listWebKalamThemes, saveWebKalamTheme } from "@/lib/web-materi-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const pid = Number(new URL(req.url).searchParams.get("programId") || 0) || undefined;
    const themes = await listWebKalamThemes(pid);
    return NextResponse.json({ themes });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat tema Kalam" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    if (!body?.program_id) {
      return NextResponse.json({ error: "program_id wajib diisi" }, { status: 400 });
    }
    const theme = await saveWebKalamTheme({
      id: body.id ? Number(body.id) : undefined,
      program_id: Number(body.program_id),
      title: body.title,
      title_arab: body.title_arab,
      description: body.description,
      role_ai: body.role_ai,
      role_santri: body.role_santri,
      level: body.level,
      target_vocab: body.target_vocab,
      custom_instruction: body.custom_instruction,
      sort_order: body.sort_order,
      is_active: body.is_active,
    });
    return NextResponse.json({ theme });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan tema Kalam" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const id = Number(new URL(req.url).searchParams.get("id") || 0);
    if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    const deleted = await deleteWebKalamTheme(id);
    if (!deleted) return NextResponse.json({ error: "Tema Kalam tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus tema Kalam" },
      { status: 500 }
    );
  }
}
