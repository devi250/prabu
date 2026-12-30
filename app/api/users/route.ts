import { NextResponse } from "next/server";
import { getUsers } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const users = await getUsers();
    return NextResponse.json({
      ok: true,
      users: users.map((user) => ({ id: user.id, name: user.name })),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not load users." },
      { status: 500 }
    );
  }
}
