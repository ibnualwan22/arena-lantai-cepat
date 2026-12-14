import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";
import { getGameSettings, updateGameSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const settings = await getGameSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat pengaturan" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const settings = await updateGameSettings(body);
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan pengaturan" },
      { status: 500 }
    );
  }
}
