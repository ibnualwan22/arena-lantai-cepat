import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { CMS_SESSION_COOKIE, signCmsSession, verifyCmsSession } from "./session-token";
import type { CmsAdminSession } from "./types";

export { CMS_SESSION_COOKIE, signCmsSession, verifyCmsSession };

export async function getCmsSession(): Promise<CmsAdminSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CMS_SESSION_COOKIE)?.value;
  return verifyCmsSession(raw);
}

export async function setCmsSessionCookie(session: {
  userId: string;
  username: string;
  nama: string;
  role: "ADMIN";
}) {
  const token = await signCmsSession(session);
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";
  cookieStore.set(CMS_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function clearCmsSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(CMS_SESSION_COOKIE, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
}

export async function requireCmsAdmin(): Promise<
  { session: CmsAdminSession; error?: undefined } | { session?: undefined; error: NextResponse }
> {
  const session = await getCmsSession();
  if (!session || session.role !== "ADMIN") {
    return {
      error: NextResponse.json(
        { error: "Unauthorized — silakan login sebagai Super Admin SIAKAD" },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export function validateExternalCmsApiKey(req: Request): boolean {
  const expected = process.env.CMS_API_KEY?.trim();
  if (!expected) {
    // Allow local dev without key only when NODE_ENV !== production
    return process.env.NODE_ENV !== "production";
  }
  const provided = req.headers.get("x-api-key")?.trim();
  return Boolean(provided && provided === expected);
}
