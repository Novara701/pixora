import { NextResponse } from "next/server";
import { requireUser, isAdmin } from "@/lib/auth";
import { repo } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!isAdmin(user)) {
      return NextResponse.json({ error: "Admin only." }, { status: 403 });
    }
    const { id } = await params;
    const { role, credits, disabled } = await req.json();

    const target = await repo.users.findById(id);
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

    if (typeof role === "string") {
      await repo.users.update(id, { role: role as any });
    }
    if (typeof disabled === "boolean") {
      await repo.users.update(id, { disabled } as any);
    }
    if (typeof credits === "number") {
      const account = await repo.creditAccounts.findOneBy((a) => a.userId === id);
      if (account) {
        const delta = credits - account.balance;
        await repo.creditTransactions.create({
          userId: id,
          type: delta >= 0 ? "earn" : "spend",
          amount: Math.abs(delta),
          description: "Admin credit adjustment",
          referenceId: "admin",
        });
        await repo.creditAccounts.update(account.id, { balance: credits });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update user." }, { status: 401 });
  }
}
