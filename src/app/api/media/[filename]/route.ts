import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

const MEDIA_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
};
const GENERATED_FILENAME = /^[0-9a-f-]{36}-(?:image\.(?:png|jpg|webp)|video\.mp4)$/;

async function serveMedia(request: Request, filename: string) {
  if (!GENERATED_FILENAME.test(filename)) return new Response(null, { status: 404 });
  const filePath = path.join(process.cwd(), "public", "uploads", "generations", filename);
  const file = await stat(filePath).catch(() => null);
  if (!file?.isFile() || file.size === 0) return new Response(null, { status: 404 });

  const headers = new Headers({
    "Content-Type": MEDIA_TYPES[path.extname(filename)],
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
  let start = 0;
  let end = file.size - 1;
  let status = 200;
  const range = request.headers.get("range");
  if (range && request.method === "GET") {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      if (match[1]) {
        start = Number(match[1]);
        if (match[2]) end = Math.min(Number(match[2]), end);
      } else {
        start = Math.max(0, file.size - Number(match[2]));
      }
    }
    if (!match || (!match[1] && !match[2]) || start > end) {
      headers.set("Content-Range", `bytes */${file.size}`);
      headers.set("Cache-Control", "no-store");
      return new Response(null, { headers, status: 416 });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${file.size}`);
    status = 206;
  }
  headers.set("Content-Length", String(end - start + 1));
  const body = request.method === "HEAD" ? null
    : Readable.toWeb(createReadStream(filePath, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(body, { headers, status });
}

export async function GET(request: Request, { params }: { params: { filename: string } }) {
  return serveMedia(request, params.filename);
}

export const HEAD = GET;
