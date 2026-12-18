import { NextResponse } from "next/server";
import { requireUser, isAdmin } from "@/lib/auth";
import { repo } from "@/lib/db";

export async function GET() {
  try {
    const user = await requireUser();
    if (!isAdmin(user)) {
      return NextResponse.json({ error: "Admin only." }, { status: 403 });
    }

    const users = await repo.users.findAll();
    const accounts = await repo.creditAccounts.findAll();
    const generations = await repo.generations.findAll();

    const usersWithCredits = users.map((u) => {
      const acc = accounts.find((a) => a.userId === u.id);
      return {
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        provider: u.provider,
        credits: acc?.balance ?? 0,
        createdAt: u.createdAt,
      };
    });

    const stats = {
      totalUsers: users.length,
      totalGenerations: generations.length,
      totalCredits: accounts.reduce((s, a) => s + a.balance, 0),
      failedGenerations: generations.filter((g) => g.status === "failed").length,
    };

    return NextResponse.json({ users: usersWithCredits, stats, generations: generations.slice(0, 50) });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load admin data." }, { status: 401 });
  }
}
