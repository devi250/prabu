"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { searchTickets } from "@/lib/search";
import type { TicketStatus } from "@/lib/tickets";
import { useTickets } from "@/lib/ticket-store";

type StatusFilter = "All" | TicketStatus;

const statusOptions: StatusFilter[] = ["All", "Open", "In progress", "Closed"];

export default function Home() {
  const tickets = useTickets();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const filteredTickets = searchTickets(tickets, search).filter(
    (ticket) => statusFilter === "All" || ticket.status === statusFilter
  );

  return (
    <main className="min-h-screen bg-white px-6 py-12 text-neutral-900">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-blue-600">
              Support Desk
            </h1>
            <p className="mt-2 text-neutral-600">
              Report and track problems for students and staff.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/settings"
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:border-blue-600 hover:text-blue-600"
            >
              Settings
            </Link>
            <Link
              href="/tickets/new"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              New Ticket
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title"
            aria-label="Search tickets by title"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-blue-600 focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            aria-label="Filter by status"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none sm:w-48"
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200">
          {filteredTickets.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-neutral-600">
              No tickets match your search
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-blue-50 text-neutral-700">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td className="px-4 py-3 text-neutral-600">{ticket.id}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/tickets/${ticket.id}`}
                        className="text-blue-600 hover:underline"
                      >
                        {ticket.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {ticket.priority}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  );
}
