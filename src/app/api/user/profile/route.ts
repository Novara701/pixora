import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { repo } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const { name } = await req.json();
    if (typeof name !== "string" || name.trim().length < 1) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }
    await repo.users.update(user.id, { name: name.trim() });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update profile." }, { status: 401 });
  }
}
