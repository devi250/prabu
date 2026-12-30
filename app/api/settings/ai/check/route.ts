import { NextResponse } from "next/server";
import { checkProviderKey, validateProviderAddress } from "@/lib/ai";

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

  const record = data as Record<string, unknown>;
  const rawAddress =
    typeof record.address === "string" ? record.address.trim() : "";
  const apiKey = typeof record.apiKey === "string" ? record.apiKey.trim() : "";

  let address: string;
  try {
    address = validateProviderAddress(rawAddress);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Address must start with https://",
      400
    );
  }

  if (!apiKey) {
    return fail("Please paste an API key.", 400);
  }

  try {
    const models = await checkProviderKey(address, apiKey);
    return NextResponse.json({ ok: true, models });
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Could not check the API key.";
    return fail(message, 502);
  }
}
