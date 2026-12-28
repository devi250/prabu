"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { TicketPriority } from "@/lib/tickets";
import { addTicket } from "@/lib/ticket-store";

const priorities: TicketPriority[] = ["Low", "Medium", "High"];

export default function NewTicketPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim() === "") {
      setError("Please enter a title");
      return;
    }
    const ticket = addTicket({
      title: title.trim(),
      description: description.trim(),
      priority,
    });
    void fetch("/api/notify/ticket-raised", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ticket),
      keepalive: true,
    }).catch((error) => {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`Email request failed: ${reason}`);
    });
    router.push("/");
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

        <h1 className="mt-6 text-3xl font-semibold text-blue-600">
          New Ticket
        </h1>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-6 rounded-lg border border-neutral-200 p-6"
        >
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-neutral-700"
            >
              Title
            </label>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <input
                id="title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                aria-invalid={error !== ""}
                className="w-full max-w-md rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none"
              />
              {error !== "" && (
                <span className="text-sm text-blue-600">{error}</span>
              )}
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="description"
              className="block text-sm font-medium text-neutral-700"
            >
              Description
            </label>
            <textarea
              id="description"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <label
              htmlFor="priority"
              className="block text-sm font-medium text-neutral-700"
            >
              Priority
            </label>
            <select
              id="priority"
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as TicketPriority)
              }
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none sm:w-48"
            >
              {priorities.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Submit
          </button>
        </form>
      </div>
    </main>
  );
}
