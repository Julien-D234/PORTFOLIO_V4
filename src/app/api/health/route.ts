import { NextResponse } from "next/server";
import { pingDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const ok = await pingDb();
  return NextResponse.json(
    { status: ok ? "ok" : "unavailable" },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
