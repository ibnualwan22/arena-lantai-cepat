import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CMS_SESSION_COOKIE, verifyCmsSession } from "./lib/session-token";

// Lindungi halaman dashboard admin CMS (/, /roblox, /mufrodatuna)
// Route /login, /api/auth/*, /api/roblox/*, /api/mufrodatuna/* tetap terbuka sesuai mekanisme auth masing-masing.
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(CMS_SESSION_COOKIE)?.value;
  const session = await verifyCmsSession(token);
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
