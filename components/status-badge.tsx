import type { TicketStatus } from "@/lib/tickets";

const styles: Record<TicketStatus, string> = {
  Open: "bg-blue-600 text-white",
  "In progress": "bg-blue-100 text-blue-800",
  Closed: "bg-neutral-200 text-neutral-700",
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {status}
    </span>
  );
}
