"use client";

import Link from "next/link";
import { use, useEffect, useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/status-badge";
import type { TicketPriority, TicketStatus } from "@/lib/tickets";
import { updateStoredTicket, useTickets } from "@/lib/ticket-store";

type TicketView = {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigned_to: number | null;
  created_at?: string;
};

type UserOption = {
  id: number;
  name: string;
};

type ReplyView = {
  id: number;
  ticket_id: number;
  body: string;
  created_at: string;
};

const statusOptions: TicketStatus[] = ["Open", "In progress", "Closed"];
const priorityOptions: TicketPriority[] = ["Low", "Medium", "High"];

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const data: unknown = await response.json();
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
  } catch {
    // Ignore invalid JSON from failed requests.
  }
  return {};
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 16).replace("T", " ");
}

export default function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const ticketId = Number(id);
  const tickets = useTickets();
  const localTicket = tickets.find((item) => item.id === ticketId);

  const [ticketState, setTicketState] = useState<{
    id: string;
    ticket: TicketView;
  } | null>(null);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [replies, setReplies] = useState<ReplyView[]>([]);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState<TicketStatus>(
    localTicket?.status ?? "Open"
  );
  const [priority, setPriority] = useState<TicketPriority>(
    localTicket?.priority ?? "Medium"
  );
  const [assignedTo, setAssignedTo] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const [suggesting, setSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState<TicketPriority | null>(null);
  const [suggestError, setSuggestError] = useState("");

  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyError, setReplyError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [ticketResponse, usersResponse, repliesResponse] =
        await Promise.all([
          fetch(`/api/tickets/${id}`, { cache: "no-store" }).catch(() => null),
          fetch("/api/users", { cache: "no-store" }).catch(() => null),
          fetch(`/api/tickets/${id}/replies`, { cache: "no-store" }).catch(
            () => null
          ),
        ]);

      if (cancelled) return;

      if (ticketResponse && ticketResponse.ok) {
        const data = await readJson(ticketResponse);
        if (data.ok && data.ticket) {
          const nextTicket = data.ticket as TicketView;
          setTicketState({ id, ticket: nextTicket });
          setStatus(nextTicket.status);
          setPriority(nextTicket.priority);
          setAssignedTo(
            nextTicket.assigned_to === null ||
              nextTicket.assigned_to === undefined
              ? ""
              : String(nextTicket.assigned_to)
          );
        }
      }

      if (usersResponse && usersResponse.ok) {
        const data = await readJson(usersResponse);
        if (data.ok && Array.isArray(data.users)) {
          setUsers(data.users as UserOption[]);
        }
      }

      if (repliesResponse && repliesResponse.ok) {
        const data = await readJson(repliesResponse);
        if (data.ok && Array.isArray(data.replies)) {
          setReplies(data.replies as ReplyView[]);
        }
      }

      if (!cancelled) setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const remoteTicket =
    ticketState && ticketState.id === id ? ticketState.ticket : null;
  const ticket: TicketView | null =
    remoteTicket ??
    (localTicket
      ? {
          ...localTicket,
          assigned_to: null,
        }
      : null);

  async function patchTicket(
    patch: {
      status?: TicketStatus;
      priority?: TicketPriority;
      assigned_to?: number | null;
    },
    successMessage: string
  ): Promise<boolean> {
    setSaving(true);
    setSaveMessage("");
    setSaveError("");
    try {
      const response = await fetch(`/api/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok || !data.ticket) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not save the ticket."
        );
      }

      const updated = data.ticket as TicketView;
      setTicketState({ id, ticket: updated });
      setStatus(updated.status);
      setPriority(updated.priority);
      setAssignedTo(
        updated.assigned_to === null || updated.assigned_to === undefined
          ? ""
          : String(updated.assigned_to)
      );
      updateStoredTicket(updated.id, {
        status: updated.status,
        priority: updated.priority,
      });
      setSaveMessage(successMessage);
      return true;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setSaveError(reason);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuggestion(null);
    setSuggestError("");
    await patchTicket(
      {
        status,
        priority,
        assigned_to: assignedTo === "" ? null : Number(assignedTo),
      },
      "Ticket saved."
    );
  }

  async function handleSuggest() {
    setSuggesting(true);
    setSuggestError("");
    setSuggestion(null);
    try {
      const response = await fetch(`/api/tickets/${id}/suggest`, {
        method: "POST",
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "AI could not suggest a priority."
        );
      }
      const value = data.priority;
      if (value === "Low" || value === "Medium" || value === "High") {
        setSuggestion(value);
      } else {
        throw new Error("AI did not suggest a valid priority.");
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setSuggestError(reason);
    } finally {
      setSuggesting(false);
    }
  }

  async function handleUseSuggestion() {
    if (!suggestion) return;
    const chosen = suggestion;
    setSuggestError("");
    const saved = await patchTicket(
      { priority: chosen },
      `Priority set to ${chosen}.`
    );
    if (saved) {
      setSuggestion(null);
    }
  }

  async function handleReplySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (replyText.trim() === "") {
      setReplyError("Please write a reply.");
      return;
    }

    setSendingReply(true);
    setReplyError("");
    setReplyMessage("");
    try {
      const response = await fetch(`/api/tickets/${id}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText }),
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok || !data.reply) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not save the reply."
        );
      }

      const savedReply = data.reply as ReplyView;
      setReplies((current) => [...current, savedReply]);
      setReplyText("");
      if (data.emailSent === false) {
        setReplyMessage(
          "Reply saved, but the email could not be sent. Please tell the team another way."
        );
      } else {
        setReplyMessage("Reply saved and email sent.");
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setReplyError(reason);
    } finally {
      setSendingReply(false);
    }
  }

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
          <p className="mt-6 text-neutral-600">
            {loading ? "Loading ticket..." : "Ticket not found"}
          </p>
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
              <div>
                <span className="text-neutral-500">Assigned to: </span>
                <span className="text-neutral-900">
                  {ticket.assigned_to === null
                    ? "Nobody"
                    : users.find((user) => user.id === ticket.assigned_to)
                        ?.name ?? "Unknown user"}
                </span>
              </div>
            </div>
            <p className="mt-6 text-neutral-700">{ticket.description}</p>

            <section className="mt-8 border-t border-neutral-200 pt-6">
              <h2 className="text-lg font-semibold text-neutral-900">
                Work on this ticket
              </h2>
              <form onSubmit={handleSaveChanges} className="mt-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="ticket-status"
                      className="block text-sm font-medium text-neutral-700"
                    >
                      Status
                    </label>
                    <select
                      id="ticket-status"
                      value={status}
                      onChange={(event) =>
                        setStatus(event.target.value as TicketStatus)
                      }
                      className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none"
                    >
                      {statusOptions.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="ticket-priority"
                      className="block text-sm font-medium text-neutral-700"
                    >
                      Priority
                    </label>
                    <select
                      id="ticket-priority"
                      value={priority}
                      onChange={(event) =>
                        setPriority(event.target.value as TicketPriority)
                      }
                      className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none"
                    >
                      {priorityOptions.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="ticket-assigned"
                      className="block text-sm font-medium text-neutral-700"
                    >
                      Assigned to
                    </label>
                    <select
                      id="ticket-assigned"
                      value={assignedTo}
                      onChange={(event) => setAssignedTo(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="">Nobody</option>
                      {users.map((user) => (
                        <option key={user.id} value={String(user.id)}>
                          {user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSuggest()}
                    disabled={suggesting || saving}
                    className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:border-blue-600 hover:text-blue-600 disabled:opacity-60"
                  >
                    {suggesting ? "Thinking..." : "Suggest priority"}
                  </button>
                  {saveMessage !== "" && (
                    <span className="text-sm text-blue-600">{saveMessage}</span>
                  )}
                  {saveError !== "" && (
                    <span className="text-sm text-red-600">{saveError}</span>
                  )}
                </div>
              </form>

              {suggestError !== "" && (
                <p className="mt-3 text-sm text-red-600">{suggestError}</p>
              )}

              {suggestion && (
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm">
                  <span>
                    Suggested priority:{" "}
                    <strong className="text-neutral-900">{suggestion}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleUseSuggestion()}
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    Use
                  </button>
                </div>
              )}
            </section>

            <section className="mt-8 border-t border-neutral-200 pt-6">
              <h2 className="text-lg font-semibold text-neutral-900">
                Replies
              </h2>
              <form onSubmit={handleReplySubmit} className="mt-4">
                <label
                  htmlFor="ticket-reply"
                  className="block text-sm font-medium text-neutral-700"
                >
                  Reply
                </label>
                <textarea
                  id="ticket-reply"
                  rows={3}
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none"
                />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={sendingReply}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {sendingReply ? "Sending..." : "Send"}
                  </button>
                  {replyMessage !== "" && (
                    <span className="text-sm text-blue-600">
                      {replyMessage}
                    </span>
                  )}
                  {replyError !== "" && (
                    <span className="text-sm text-red-600">{replyError}</span>
                  )}
                </div>
              </form>

              <div className="mt-6">
                <h3 className="text-sm font-medium text-neutral-700">
                  Old replies
                </h3>
                {replies.length === 0 ? (
                  <p className="mt-3 text-sm text-neutral-500">
                    No replies yet
                  </p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {replies.map((reply) => (
                      <li
                        key={reply.id}
                        className="rounded-lg border border-neutral-200 p-3 text-sm"
                      >
                        <p className="whitespace-pre-wrap text-neutral-800">
                          {reply.body}
                        </p>
                        <p className="mt-2 text-xs text-neutral-500">
                          {formatTime(reply.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
