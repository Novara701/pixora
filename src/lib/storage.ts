import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const PUBLIC_BASE = process.env.NEXT_PUBLIC_APP_URL || "";

export interface StorageProvider {
  upload(file: Buffer | Uint8Array, options: { filename: string; contentType: string; folder?: string }): Promise<{ url: string; path: string }>;
  delete(filePath: string): Promise<void>;
  getUrl(filePath: string): string;
}

class LocalStorage implements StorageProvider {
  async upload(file: Buffer | Uint8Array, options: { filename: string; contentType: string; folder?: string }): Promise<{ url: string; path: string }> {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const safeName = options.filename.replace(/[^a-zA-Z0-9.-]/g, "_");
    const relativePath = `uploads/${options.folder ? options.folder + "/" : ""}${randomUUID()}-${safeName}`;
    const fullPath = path.join(process.cwd(), "public", relativePath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, Buffer.from(file));
    return {
      url: `/${relativePath}`,
      path: relativePath,
    };
  }

  async delete(filePath: string): Promise<void> {
    try {
      await fs.unlink(path.join(process.cwd(), "public", filePath));
    } catch {
      // ignore missing
    }
  }

  getUrl(filePath: string): string {
    return `/${filePath.replace(/^\/+/, "")}`;
  }
}

export const storage: StorageProvider = new LocalStorage();

export function isExternalUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.startsWith("http://") || url.startsWith("https://");
}
