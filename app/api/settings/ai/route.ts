import { NextResponse } from "next/server";
import { validateProviderAddress } from "@/lib/ai";
import { encryptSecret } from "@/lib/crypto";
import { listAiProviders, saveAiProvider } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function GET() {
  try {
    const providers = await listAiProviders();
    return NextResponse.json({
      ok: true,
      providers: providers.map((provider) => ({
        name: provider.name,
        model: provider.model,
        hint: provider.hint,
        active: provider.active,
      })),
    });
  } catch {
    return fail("Could not load AI settings.", 500);
  }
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

  const record = data as Record<string, unknown>;
  const name = typeof record.name === "string" ? record.name.trim() : "";
  const model = typeof record.model === "string" ? record.model.trim() : "";
  const apiKey = typeof record.apiKey === "string" ? record.apiKey.trim() : "";
  const rawAddress =
    typeof record.address === "string" ? record.address.trim() : "";

  if (!name) {
    return fail("Provider name is required.", 400);
  }
  if (!model) {
    return fail("Choose a model first.", 400);
  }
  if (!apiKey) {
    return fail("Please paste an API key.", 400);
  }

  let address: string;
  try {
    address = validateProviderAddress(rawAddress);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Address must start with https://",
      400
    );
  }

  let secret: string;
  try {
    secret = encryptSecret(apiKey);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not encrypt the API key.",
      500
    );
  }

  const hint = apiKey.slice(-4);
  try {
    const saved = await saveAiProvider({
      name,
      address,
      model,
      secret,
      hint,
    });
    return NextResponse.json({
      ok: true,
      provider: {
        name: saved.name,
        model: saved.model,
        hint: saved.hint,
        active: saved.active,
      },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`AI provider save failed: ${reason}`);
    return fail(saveErrorMessage(reason), 500);
  }
}

function saveErrorMessage(reason: string): string {
  if (reason.includes("Database is not configured")) {
    return "Database is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local.";
  }
  if (reason.includes("(401)") || reason.includes("(403)")) {
    return "The database refused access. Check the Supabase service role key.";
  }
  if (
    reason.includes("(404)") ||
    reason.toLowerCase().includes("schema cache") ||
    reason.toLowerCase().includes("does not exist")
  ) {
    return "The ai_providers table was not found. Run db/ai.sql in Supabase.";
  }
  return "Could not save the AI provider. The server log now has the exact database error.";
}
