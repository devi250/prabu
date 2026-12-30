import { NextResponse } from "next/server";
import { deleteAiProvider, getAiProvider } from "@/lib/supabase";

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

  const rawName = (data as Record<string, unknown>).name;
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name) {
    return fail("Provider name is required.", 400);
  }

  try {
    const provider = await getAiProvider(name);
    if (!provider) {
      return fail("Provider not found.", 404);
    }
    await deleteAiProvider(name);
    return NextResponse.json({ ok: true });
  } catch {
    return fail("Could not remove the provider.", 500);
  }
}
