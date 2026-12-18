import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { generationService } from "@/lib/ai/service";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const generation = await generationService.getStatus(id, user.id);
    return NextResponse.json({ generation });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to get generation status." }, { status: 401 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const ok = await generationService.deleteForUser(id, user.id);
    if (!ok) {
      return NextResponse.json({ error: "Generation not found or not authorized." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to delete generation." }, { status: 401 });
  }
}
