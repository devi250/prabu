import { NextResponse } from "next/server";
import { getTicketById, updateTicket, userExists } from "@/lib/supabase";
import type { TicketPriority, TicketStatus } from "@/lib/tickets";

export const dynamic = "force-dynamic";

const allowedStatuses: TicketStatus[] = ["Open", "In progress", "Closed"];
const allowedPriorities: TicketPriority[] = ["Low", "Medium", "High"];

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
  const id = parseTicketId(rawId);
  if (id === null) {
    return fail("Invalid ticket id.", 400);
  }

  try {
    const ticket = await getTicketById(id);
    if (!ticket) {
      return fail("Ticket not found.", 404);
    }
    return NextResponse.json({ ok: true, ticket });
  } catch {
    return fail("Could not load the ticket.", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseTicketId(rawId);
  if (id === null) {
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

  const record = data as Record<string, unknown>;
  const patch: {
    status?: TicketStatus;
    priority?: TicketPriority;
    assigned_to?: number | null;
  } = {};
  let hasField = false;

  if ("status" in record) {
    hasField = true;
    if (
      typeof record.status !== "string" ||
      !allowedStatuses.includes(record.status as TicketStatus)
    ) {
      return fail("Status must be Open, In progress or Closed.", 400);
    }
    patch.status = record.status as TicketStatus;
  }

  if ("priority" in record) {
    hasField = true;
    if (
      typeof record.priority !== "string" ||
      !allowedPriorities.includes(record.priority as TicketPriority)
    ) {
      return fail("Priority must be Low, Medium or High.", 400);
    }
    patch.priority = record.priority as TicketPriority;
  }

  if ("assigned_to" in record) {
    hasField = true;
    const value = record.assigned_to;
    if (value === null) {
      patch.assigned_to = null;
    } else if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value <= 0
    ) {
      return fail("Assigned to must be a user or Nobody.", 400);
    } else {
      try {
        const exists = await userExists(value);
        if (!exists) {
          return fail("Unknown user.", 400);
        }
      } catch {
        return fail("Could not check the user.", 500);
      }
      patch.assigned_to = value;
    }
  }

  if (!hasField) {
    return fail("No changes were provided.", 400);
  }

  try {
    const ticket = await updateTicket(id, patch);
    if (!ticket) {
      return fail("Ticket not found.", 404);
    }
    return NextResponse.json({ ok: true, ticket });
  } catch {
    return fail("Could not save the ticket.", 500);
  }
}
