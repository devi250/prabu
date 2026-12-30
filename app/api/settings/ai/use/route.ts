import { NextResponse } from "next/server";
import { activateAiProvider, getAiProvider } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return fail("Invalid JSON body.", 400);
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return fail("Invalid request body.", 400);
  }

  const name =
    typeof (data as Record<string, unknown>).name === "string"
      ? ((data as Record<string, unknown>).name as string).trim()
      : "";
  if (!name) {
    return fail("Provider name is required.", 400);
  }

  try {
    const provider = await getAiProvider(name);
    if (!provider) {
      return fail("Provider not found.", 404);
    }
    await activateAiProvider(name);
    return NextResponse.json({ ok: true });
  } catch {
    return fail("Could not use this provider.", 500);
  }
}
