import { NextResponse } from "next/server";
import { setCmsSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = typeof body?.username === "string" ? body.username.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password SIAKAD wajib diisi." },
        { status: 400 }
      );
    }

    const siakadUrl = (process.env.SIAKAD_API_URL || "https://siakad.markazarabiyah.site").replace(
      /\/+$/,
      ""
    );
    const apiKey = process.env.SIAKAD_API_KEY?.trim() || "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "SIAKAD_API_KEY belum dikonfigurasi di server CMS." },
        { status: 500 }
      );
    }

    const res = await fetch(`${siakadUrl}/api/external/auth/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({ username, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.data) {
      return NextResponse.json(
        { error: data?.error || "Username atau password SIAKAD tidak valid." },
        { status: 401 }
      );
    }

    if (data.data.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak. Hanya akun Super Admin (ADMIN) SIAKAD yang dapat masuk ke CMS." },
        { status: 403 }
      );
    }

    await setCmsSessionCookie({
      userId: String(data.data.id),
      username: String(data.data.username),
      nama: String(data.data.nama || data.data.username),
      role: "ADMIN",
    });

    return NextResponse.json({
      success: true,
      user: {
        userId: String(data.data.id),
        username: String(data.data.username),
        nama: String(data.data.nama || data.data.username),
        role: "ADMIN",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghubungi server SIAKAD." },
      { status: 500 }
    );
  }
}
