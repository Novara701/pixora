import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getCreditAccount, plans } from "@/lib/credits";

export async function GET() {
  try {
    const user = await requireUser();
    const account = await getCreditAccount(user.id);
    return NextResponse.json({ credits: account?.balance ?? 0, plans });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load credits." }, { status: 401 });
  }
}
