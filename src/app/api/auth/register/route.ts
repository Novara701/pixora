import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { hashPassword, comparePassword, createSessionToken, setSessionCookie } from "@/lib/auth";
import { ensureCreditAccount } from "@/lib/credits";

export async function POST(req: Request) {
  try {
    const { email, name, password } = await req.json();
    if (!email || !name || !password) {
      return NextResponse.json({ error: "Email, name and password are required." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const existing = await repo.users.findOneBy((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const user = await repo.users.create({
      email: email.toLowerCase(),
      name,
      role: "user",
      provider: "email",
      emailVerified: true,
    });

    // Stash password hash on the user record for login (kept out of the public User type).
    await repo.users.update(user.id, { passwordHash: hashPassword(password) } as any);
    await ensureCreditAccount(user.id);

    const token = createSessionToken(user);
    await setSessionCookie(token);

    const { passwordHash: _, ...publicUser } = user as any;
    return NextResponse.json({ user: publicUser });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Registration failed." }, { status: 500 });
  }
}
