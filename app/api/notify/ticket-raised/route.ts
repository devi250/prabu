import { NextResponse } from "next/server";
import { sendTicketRaisedEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const ticket = await request.json();

    if (
      !ticket ||
      typeof ticket.id !== "number" ||
      typeof ticket.title !== "string" ||
      typeof ticket.description !== "string" ||
      typeof ticket.priority !== "string"
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid ticket" },
        { status: 400 }
      );
    }

    await sendTicketRaisedEmail({
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Email request failed: ${reason}`);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
