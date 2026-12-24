"use client";

import { useSyncExternalStore } from "react";
import {
  tickets as initialTickets,
  type Ticket,
  type TicketPriority,
} from "@/lib/tickets";

let currentTickets: Ticket[] = [...initialTickets];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return currentTickets;
}

export function addTicket(input: {
  title: string;
  description: string;
  priority: TicketPriority;
}): Ticket {
  const nextId =
    currentTickets.reduce((max, ticket) => Math.max(max, ticket.id), 100) + 1;
  const ticket: Ticket = {
    id: nextId,
    title: input.title,
    description: input.description,
    status: "Open",
    priority: input.priority,
  };
  currentTickets = [...currentTickets, ticket];
  listeners.forEach((listener) => listener());
  return ticket;
}

export function useTickets() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
