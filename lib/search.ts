import type { Ticket } from "@/lib/tickets";

export function searchTickets(tickets: Ticket[], query: string): Ticket[] {
  const normalizedQuery = query.trim().toLowerCase();

  return tickets.filter((ticket) =>
    ticket.title.toLowerCase().includes(normalizedQuery)
  );
}
