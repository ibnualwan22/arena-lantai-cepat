import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { createProgram, listPrograms } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const programs = await listPrograms();
    return NextResponse.json({ programs });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat daftar program" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json({ error: "Nama program wajib diisi" }, { status: 400 });
    }
    const program = await createProgram({
      name: body.name,
      description: body.description,
      color: body.color,
      slug: body.slug,
      sort_order: body.sort_order,
      is_active: body.is_active,
      siakad_program_id: body.siakad_program_id ?? null,
      siakad_program_name: body.siakad_program_name ?? "",
      akbarnas_bulan: body.akbarnas_bulan ?? null,
      enable_roblox: body.enable_roblox,
      enable_web: body.enable_web,
      web_game_config: body.web_game_config,
    });
    return NextResponse.json({ program }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat program" },
      { status: 400 }
    );
  }
}
