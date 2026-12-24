"use client";

import Link from "next/link";
import { use } from "react";
import { StatusBadge } from "@/components/status-badge";
import { useTickets } from "@/lib/ticket-store";

export default function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const tickets = useTickets();
  const ticket = tickets.find((item) => item.id === Number(id));

  return (
    <main className="min-h-screen bg-white px-6 py-12 text-neutral-900">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          Back to list
        </Link>

        {!ticket ? (
          <p className="mt-6 text-neutral-600">Ticket not found</p>
        ) : (
          <div className="mt-6 rounded-lg border border-neutral-200 p-6">
            <h1 className="text-2xl font-semibold text-blue-600">
              {ticket.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-6 text-sm">
              <div>
                <span className="text-neutral-500">Status: </span>
                <StatusBadge status={ticket.status} />
              </div>
              <div>
                <span className="text-neutral-500">Priority: </span>
                <span className="text-neutral-900">{ticket.priority}</span>
              </div>
            </div>
            <p className="mt-6 text-neutral-700">{ticket.description}</p>
          </div>
        )}
      </div>
    </main>
  );
}
