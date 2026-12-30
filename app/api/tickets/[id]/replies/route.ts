import { NextResponse } from "next/server";
import { sendTicketAnsweredEmail } from "@/lib/email";
import {
  getReplies,
  getTicketById,
  insertReply,
} from "@/lib/supabase";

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

export async function GET(_request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const ticketId = parseTicketId(rawId);
  if (ticketId === null) {
    return fail("Invalid ticket id.", 400);
  }

  try {
    const ticket = await getTicketById(ticketId);
    if (!ticket) {
      return fail("Ticket not found.", 404);
    }
    const replies = await getReplies(ticketId);
    return NextResponse.json({ ok: true, replies });
  } catch {
    return fail("Could not load replies.", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const ticketId = parseTicketId(rawId);
  if (ticketId === null) {
    return fail("Invalid ticket id.", 400);
  }

  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return fail("Invalid JSON body.", 400);
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return fail("Invalid request body.", 400);
  }

  const rawBody = (data as Record<string, unknown>).body;
  if (typeof rawBody !== "string" || rawBody.trim() === "") {
    return fail("Reply cannot be empty.", 400);
  }
  const body = rawBody.trim();

  try {
    const ticket = await getTicketById(ticketId);
    if (!ticket) {
      return fail("Ticket not found.", 404);
    }

    const reply = await insertReply(ticketId, body);

    let emailSent = false;
    try {
      emailSent = await sendTicketAnsweredEmail(ticketId, body);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`Reply email failed: ${reason}`);
      emailSent = false;
    }

    return NextResponse.json({ ok: true, reply, emailSent });
  } catch {
    return fail("Could not save the reply.", 500);
  }
}
