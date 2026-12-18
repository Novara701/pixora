import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { generationService } from "@/lib/ai/service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const isFavorite = await generationService.toggleFavorite(id, user.id);
    return NextResponse.json({ isFavorite });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to toggle favorite." }, { status: 401 });
  }
}
