import { NextResponse } from "next/server";
import { requireCmsAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireCmsAdmin();
  if (auth.error) return auth.error;

  const siakadUrl = (process.env.SIAKAD_API_URL || "https://siakad.markazarabiyah.site").replace(
    /\/+$/,
    ""
  );
  const apiKey = process.env.SIAKAD_API_KEY?.trim() || "";

  if (!apiKey) {
    return NextResponse.json({
      connected: false,
      programs: [],
      error: "SIAKAD_API_KEY belum dikonfigurasi di server CMS.",
    });
  }

  try {
    const res = await fetch(`${siakadUrl}/api/external/programs`, {
      headers: { "x-api-key": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return NextResponse.json({
        connected: false,
        programs: [],
        error: data?.error || `Gagal memuat program dari SIAKAD (HTTP ${res.status})`,
      });
    }
    return NextResponse.json({
      connected: true,
      programs: Array.isArray(data.data) ? data.data : [],
    });
  } catch (err) {
    return NextResponse.json({
      connected: false,
      programs: [],
      error: err instanceof Error ? err.message : "Tidak dapat menghubungi server SIAKAD.",
    });
  }
}
