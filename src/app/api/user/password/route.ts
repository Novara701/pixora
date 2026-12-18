import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { repo } from "@/lib/db";
import { hashPassword, comparePassword } from "@/lib/auth";

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const { currentPassword, newPassword } = await req.json();
    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: "Both passwords are required." }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: "New password must be at least 6 characters." }, { status: 400 });
    }

    const stored = (await repo.users.findById(user.id)) as any;
    const storedHash = stored?.passwordHash;
    if (!storedHash || !comparePassword(currentPassword, storedHash)) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    await repo.users.update(user.id, { passwordHash: hashPassword(newPassword) } as any);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to change password." }, { status: 401 });
  }
}
