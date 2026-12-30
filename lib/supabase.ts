import type { TicketPriority, TicketStatus } from "@/lib/tickets";

if (typeof window !== "undefined") {
  throw new Error("lib/supabase.ts can only be used on the server");
}

export type TicketRecord = {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigned_to: number | null;
  created_at: string;
};

export type UserRecord = {
  id: number;
  name: string;
  email: string;
};

export type ReplyRecord = {
  id: number;
  ticket_id: number;
  body: string;
  created_at: string;
};

export type AiProviderPublic = {
  name: string;
  model: string;
  hint: string;
  active: boolean;
};

export type AiProviderFull = AiProviderPublic & {
  address: string;
  secret: string;
};

function getSupabaseConfig() {
  const url =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_KEY;

  if (!url || !key) {
    throw new Error("Database is not configured.");
  }

  return { url: url.replace(/\/+$/, ""), key };
}

async function request<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const { url, key } = getSupabaseConfig();
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: "application/json",
    ...(init.body ? { "Content-Type": "application/json" } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };

  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (response.status === 204) {
    return null as T;
  }

  const text = await response.text();

  if (!response.ok) {
    let detail = "";
    try {
      const parsed = JSON.parse(text) as {
        message?: unknown;
        hint?: unknown;
      };
      if (typeof parsed.message === "string") {
        detail = parsed.message;
      } else if (typeof parsed.hint === "string") {
        detail = parsed.hint;
      }
    } catch {
      // Ignore non-JSON error responses.
    }
    throw new Error(
      `Database request failed (${response.status})${detail ? `: ${detail}` : ""}`
    );
  }

  return (text ? JSON.parse(text) : null) as T;
}

function toNumber(value: unknown): number {
  return typeof value === "number" ? value : Number(value);
}

function mapTicket(row: Record<string, unknown>): TicketRecord {
  return {
    id: toNumber(row.id),
    title: String(row.title),
    description: String(row.description),
    status: row.status as TicketStatus,
    priority: row.priority as TicketPriority,
    assigned_to:
      row.assigned_to === null || row.assigned_to === undefined
        ? null
        : toNumber(row.assigned_to),
    created_at: String(row.created_at),
  };
}

function mapUser(row: Record<string, unknown>): UserRecord {
  return {
    id: toNumber(row.id),
    name: String(row.name),
    email: String(row.email),
  };
}

function mapReply(row: Record<string, unknown>): ReplyRecord {
  return {
    id: toNumber(row.id),
    ticket_id: toNumber(row.ticket_id),
    body: String(row.body),
    created_at: String(row.created_at),
  };
}

export async function getTicketById(
  id: number
): Promise<TicketRecord | null> {
  const rows = await request<Record<string, unknown>[]>(
    `tickets?id=eq.${encodeURIComponent(String(id))}&select=id,title,description,status,priority,assigned_to,created_at`
  );
  return rows.length > 0 ? mapTicket(rows[0]) : null;
}

export async function updateTicket(
  id: number,
  patch: {
    status?: TicketStatus;
    priority?: TicketPriority;
    assigned_to?: number | null;
  }
): Promise<TicketRecord | null> {
  const rows = await request<Record<string, unknown>[]>(
    `tickets?id=eq.${encodeURIComponent(String(id))}`,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(patch),
    }
  );
  return rows.length > 0 ? mapTicket(rows[0]) : null;
}

export async function getUsers(): Promise<UserRecord[]> {
  const rows = await request<Record<string, unknown>[]>(
    "users?select=id,name,email&order=name.asc"
  );
  return rows.map(mapUser);
}

export async function userExists(id: number): Promise<boolean> {
  const rows = await request<Record<string, unknown>[]>(
    `users?id=eq.${encodeURIComponent(String(id))}&select=id`
  );
  return rows.length > 0;
}

export async function getReplies(ticketId: number): Promise<ReplyRecord[]> {
  const rows = await request<Record<string, unknown>[]>(
    `replies?ticket_id=eq.${encodeURIComponent(String(ticketId))}&select=id,ticket_id,body,created_at&order=created_at.asc`
  );
  return rows.map(mapReply);
}

export async function insertReply(
  ticketId: number,
  body: string
): Promise<ReplyRecord> {
  const rows = await request<Record<string, unknown>[]>("replies", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ ticket_id: ticketId, body }),
  });
  return mapReply(rows[0]);
}

function mapProviderPublic(row: Record<string, unknown>): AiProviderPublic {
  return {
    name: String(row.name),
    model: String(row.model),
    hint: String(row.hint),
    active: Boolean(row.active),
  };
}

export async function listAiProviders(): Promise<AiProviderPublic[]> {
  const rows = await request<Record<string, unknown>[]>(
    "ai_providers?select=name,model,hint,active&order=name.asc"
  );
  return rows.map(mapProviderPublic);
}

export async function getAiProvider(
  name: string
): Promise<AiProviderFull | null> {
  const rows = await request<Record<string, unknown>[]>(
    `ai_providers?name=eq.${encodeURIComponent(name)}&select=name,address,model,secret,hint,active`
  );
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    ...mapProviderPublic(row),
    address: String(row.address),
    secret: String(row.secret),
  };
}

export async function getActiveAiProvider(): Promise<AiProviderFull | null> {
  const rows = await request<Record<string, unknown>[]>(
    "ai_providers?active=is.true&select=name,address,model,secret,hint,active&limit=1"
  );
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    ...mapProviderPublic(row),
    address: String(row.address),
    secret: String(row.secret),
  };
}

export async function saveAiProvider(input: {
  name: string;
  address: string;
  model: string;
  secret: string;
  hint: string;
}): Promise<AiProviderPublic> {
  const rows = await request<Record<string, unknown>[]>(
    "ai_providers?on_conflict=name",
    {
      method: "POST",
      headers: {
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify(input),
    }
  );
  return mapProviderPublic(rows[0]);
}

export async function turnOffAllAi(): Promise<void> {
  await request<unknown>("ai_providers?name=not.is.null", {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ active: false }),
  });
}

export async function activateAiProvider(name: string): Promise<void> {
  await turnOffAllAi();
  await request<unknown>(
    `ai_providers?name=eq.${encodeURIComponent(name)}`,
    {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ active: true }),
    }
  );
}

export async function deleteAiProvider(name: string): Promise<void> {
  await request<unknown>(
    `ai_providers?name=eq.${encodeURIComponent(name)}`,
    {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    }
  );
}
