import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { storage } from "@/lib/storage";

export async function POST(req: Request) {
  try {
    await requireUser();
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "No file provided." }, { status: 400 });

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ error: "Unsupported file type." }, { status: 400 });
    }
    const maxBytes = 10 * 1024 * 1024; // 10 MB
    const arrayBuffer = await file.arrayBuffer();
    if (arrayBuffer.byteLength > maxBytes) {
      return NextResponse.json({ error: "File too large (max 10 MB)." }, { status: 400 });
    }

    const uploaded = await storage.upload(Buffer.from(arrayBuffer), {
      filename: file.name,
      contentType: file.type,
      folder: "references",
    });

    return NextResponse.json({ url: uploaded.url, path: uploaded.path });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload failed." }, { status: 500 });
  }
}
