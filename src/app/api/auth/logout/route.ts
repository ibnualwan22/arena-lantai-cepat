import { NextResponse } from "next/server";
import { clearCmsSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  await clearCmsSessionCookie();
  return NextResponse.json({ success: true });
}
