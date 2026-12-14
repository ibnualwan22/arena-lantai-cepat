import type { CmsAdminSession } from "./types";

export const CMS_SESSION_COOKIE = "cms-session";
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 hari

function getSessionSecret(): string {
  const s =
    process.env.CMS_SESSION_SECRET?.trim() ||
    process.env.CMS_SSO_SECRET?.trim() ||
    "";
  if (s) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("CMS_SESSION_SECRET atau CMS_SSO_SECRET belum dikonfigurasi");
  }
  return "dev-cms-session-secret-change-in-prod";
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(message));
  return new Uint8Array(sig);
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function signCmsSession(input: {
  userId: string;
  username: string;
  nama: string;
  role: "ADMIN";
}): Promise<string> {
  const payload: CmsAdminSession = {
    userId: input.userId,
    username: input.username,
    nama: input.nama,
    role: "ADMIN",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await hmacSha256(getSessionSecret(), payloadB64);
  return `${payloadB64}.${bytesToBase64Url(sig)}`;
}

export async function verifyCmsSession(token: string | undefined | null): Promise<CmsAdminSession | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const expected = await hmacSha256(getSessionSecret(), payloadB64);
    const actual = base64UrlToBytes(sigB64);
    if (!constantTimeEqual(expected, actual)) return null;

    const json = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(json) as Partial<CmsAdminSession>;
    if (
      typeof parsed.userId !== "string" ||
      !parsed.userId ||
      typeof parsed.username !== "string" ||
      typeof parsed.nama !== "string" ||
      parsed.role !== "ADMIN" ||
      typeof parsed.exp !== "number" ||
      Math.floor(Date.now() / 1000) > parsed.exp
    ) {
      return null;
    }
    return {
      userId: parsed.userId,
      username: parsed.username,
      nama: parsed.nama,
      role: "ADMIN",
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
