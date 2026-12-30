"use client";

import { useSyncExternalStore } from "react";
import {
  tickets as initialTickets,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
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

export function updateStoredTicket(
  id: number,
  patch: { status?: TicketStatus; priority?: TicketPriority }
) {
  let changed = false;
  const nextTickets = currentTickets.map((ticket) => {
    if (ticket.id !== id) return ticket;
    changed = true;
    return { ...ticket, ...patch };
  });
  if (changed) {
    currentTickets = nextTickets;
    listeners.forEach((listener) => listener());
  }
}

export function useTickets() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
