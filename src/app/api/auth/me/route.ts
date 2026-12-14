import { NextResponse } from "next/server";
import { getCmsSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCmsSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, user: session });
}
