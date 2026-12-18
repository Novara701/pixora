import { NextResponse } from "next/server";
import { requireUser, isAdmin } from "@/lib/auth";
import "@/lib/ai/register";
import { getProviders, updateProviderConfig } from "@/lib/ai/registry";

export async function GET() {
  try {
    await requireUser();
    const providers = await getProviders();
    return NextResponse.json({ providers: providers.map(({ config, provider }) => ({ config, available: config.enabled && provider.enabled })) });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load providers." }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!isAdmin(user)) {
      return NextResponse.json({ error: "Admin only." }, { status: 403 });
    }
    const { id, ...patch } = await req.json();
    if (!id) return NextResponse.json({ error: "Provider id is required." }, { status: 400 });
    await updateProviderConfig(id, patch);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update provider." }, { status: 500 });
  }
}
