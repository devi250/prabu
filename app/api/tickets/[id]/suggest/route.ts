import { NextResponse } from "next/server";
import { askAiForPriority } from "@/lib/ai";
import { decryptSecret } from "@/lib/crypto";
import { checkSuggestion } from "@/lib/suggestion";
import { getActiveAiProvider, getTicketById } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

function parseTicketId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const ticketId = parseTicketId(rawId);
  if (ticketId === null) {
    return fail("Invalid ticket id.", 400);
  }

  let ticket;
  try {
    ticket = await getTicketById(ticketId);
  } catch {
    return fail("Could not load the ticket.", 500);
  }
  if (!ticket) {
    return fail("Ticket not found.", 404);
  }

  let provider;
  try {
    provider = await getActiveAiProvider();
  } catch {
    return fail("Could not load AI settings.", 500);
  }
  if (!provider) {
    return fail("AI is turned off. Turn it on in Settings.", 400);
  }

  let apiKey: string;
  try {
    apiKey = decryptSecret(provider.secret);
  } catch {
    return fail("Could not read the saved API key.", 500);
  }

  try {
    const answer = await askAiForPriority({
      address: provider.address,
      apiKey,
      model: provider.model,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
    });
    const priority = checkSuggestion(answer);
    if (!priority) {
      return fail("AI did not suggest a valid priority.", 502);
    }
    return NextResponse.json({ ok: true, priority });
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "AI could not suggest a priority. Please try again.";
    return fail(message, 502);
  }
}
