import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { comparePassword, createSessionToken, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const user = await repo.users.findOneBy((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const passwordHash = (user as any).passwordHash;
    if (!passwordHash || !comparePassword(password, passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = createSessionToken(user);
    await setSessionCookie(token);

    const { passwordHash: _, ...publicUser } = user as any;
    return NextResponse.json({ user: publicUser });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Login failed." }, { status: 500 });
  }
}
