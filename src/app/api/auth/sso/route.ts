import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { consumeSsoJti } from "@/lib/db";
import { setCmsSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

function htmlError(message: string) {
  const siakadUrl = (
    process.env.NEXT_PUBLIC_SIAKAD_URL ||
    process.env.SIAKAD_API_URL ||
    "https://siakad.markazarabiyah.site"
  ).replace(/\/+$/, "");
  return new NextResponse(
    `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SSO CMS Gagal</title></head><body style="font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px;max-width:420px"><h2 style="color:#f87171;margin:0 0 8px">Gagal masuk lewat SSO SIAKAD</h2><p style="color:#cbd5e1;font-size:14px;line-height:1.6;margin:0">${message}</p><p style="margin:18px 0 0;font-size:14px"><a href="/login" style="color:#34d399">Login manual di CMS</a> &middot; <a href="${siakadUrl}/admin/dashboard" style="color:#94a3b8">Kembali ke SIAKAD</a></p></div></body></html>`,
    { status: 401, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function GET(req: Request) {
  const secret = process.env.CMS_SSO_SECRET?.trim();
  if (!secret) {
    return htmlError("Integrasi SSO belum dikonfigurasi (CMS_SSO_SECRET kosong).");
  }

  const raw = new URL(req.url).searchParams.get("token") || "";
  const parts = raw.split(".");
  if (parts.length !== 2) return htmlError("Token SSO tidak valid.");
  const [payloadB64, sigHex] = parts;
  if (!payloadB64 || !sigHex || !/^[0-9a-f]+$/i.test(sigHex)) {
    return htmlError("Token SSO tidak valid.");
  }

  const expected = createHmac("sha256", secret).update(payloadB64).digest("hex");
  const sigBuf = Buffer.from(sigHex, "hex");
  const expBuf = Buffer.from(expected, "hex");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return htmlError("Tanda tangan token SSO tidak cocok.");
  }

  let payload: {
    userId?: string;
    username?: string;
    nama?: string;
    role?: string;
    aud?: string;
    exp?: number;
    jti?: string;
  };
  try {
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch {
    return htmlError("Payload token SSO rusak.");
  }

  if (
    !payload.userId ||
    !payload.username ||
    !payload.jti ||
    payload.aud !== "cms" ||
    payload.role !== "ADMIN" ||
    !payload.exp ||
    Date.now() / 1000 > payload.exp
  ) {
    return htmlError("Token SSO sudah kedaluwarsa atau bukan akun Super Admin SIAKAD.");
  }

  const consumed = await consumeSsoJti(payload.jti);
  if (!consumed) {
    return htmlError("Token SSO sudah pernah digunakan. Silakan klik ulang dari dashboard SIAKAD.");
  }

  await setCmsSessionCookie({
    userId: payload.userId,
    username: payload.username,
    nama: payload.nama || payload.username,
    role: "ADMIN",
  });

  // Redirect relatif agar tidak pernah loncat ke host internal proxy
  return new NextResponse(
    `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Masuk CMS…</title><script>location.href="/";</script></head><body style="font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px;max-width:420px"><h2 style="color:#34d399;margin:0 0 8px">Berhasil masuk lewat SIAKAD</h2><p style="color:#cbd5e1;font-size:14px;margin:0">Mengalihkan ke CMS Pusat Materi…</p><p style="margin:14px 0 0;font-size:14px"><a href="/" style="color:#34d399">Klik di sini jika tidak teralihkan</a></p></div></body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
