import { NextResponse } from "next/server";
import { turnOffAllAi } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await turnOffAllAi();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not turn AI off." },
      { status: 500 }
    );
  }
}
