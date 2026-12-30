import nodemailer from "nodemailer";

if (typeof window !== "undefined") {
  throw new Error("lib/email.ts can only be used on the server");
}

export type TicketEmailInfo = {
  id: number;
  title: string;
  description: string;
  priority: string;
};

async function sendEmail(subject: string, text: string): Promise<boolean> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const to = process.env.NOTIFY_EMAIL;

  if (!user || !pass || !to) {
    console.error(
      "Email not sent: GMAIL_USER, GMAIL_APP_PASSWORD or NOTIFY_EMAIL is missing."
    );
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: user,
      to,
      subject,
      text,
    });
    return true;
  } catch (error) {
    let reason = error instanceof Error ? error.message : String(error);
    reason = reason.split(pass).join("[redacted]");
    console.error(`Email not sent: ${reason}`);
    return false;
  }
}

export async function sendTicketRaisedEmail(
  ticket: TicketEmailInfo
): Promise<boolean> {
  const subject = `Ticket ${ticket.id} raised`;
  const body = [
    `Title: ${ticket.title}`,
    `Priority: ${ticket.priority}`,
    `Description: ${ticket.description}`,
  ].join("\n");

  return sendEmail(subject, body);
}

export async function sendTicketAnsweredEmail(
  ticketId: number,
  reply: string
): Promise<boolean> {
  return sendEmail(`Ticket ${ticketId} answered`, reply);
}
