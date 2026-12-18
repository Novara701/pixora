import { GenStatus, type AIProvider, type VideoGenerationParams } from "@/lib/ai/provider";
import { MAGIC_HOUR_PROVIDER, MAGIC_HOUR_VIDEO_MODEL } from "@/lib/ai/magic-hour-model";
import { storage } from "@/lib/storage";

const API = "https://api.magichour.ai/v1";

export class MagicHourProvider implements AIProvider {
  id = MAGIC_HOUR_PROVIDER;
  name = "Magic Hour";
  type = "video" as const;
  models = [MAGIC_HOUR_VIDEO_MODEL];
  enabled: boolean;
  apiKeyConfigured: boolean;
  private apiKey: string | undefined;

  constructor(config: { apiKey?: string | null }) {
    this.apiKey = config.apiKey ?? process.env.MAGIC_HOUR_API_KEY;
    this.enabled = this.apiKeyConfigured = Boolean(this.apiKey);
  }

  supportsImage() { return false; }
  supportsVideo() { return true; }
  async generateImage(): Promise<never> { throw new Error("This Magic Hour integration only supports video."); }

  private async request(endpoint: string, body?: object) {
    return fetch(API + endpoint, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${this.apiKey}`, ...(body && { "Content-Type": "application/json" }) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
  }

  async generateVideo(params: VideoGenerationParams) {
    const response = await this.request("/text-to-video", {
      model: MAGIC_HOUR_VIDEO_MODEL,
      resolution: "480p",
      aspect_ratio: params.aspectRatio,
      end_seconds: params.duration,
      audio: false,
      style: { prompt: params.prompt },
    });
    if (response.status === 402) throw new Error("Magic Hour needs 120 available credits for a five-second video.");
    if (response.status === 401 || response.status === 403) throw new Error("Magic Hour rejected the key or model access.");
    if (!response.ok) throw new Error(`Magic Hour could not start the video (HTTP ${response.status}).`);
    const { id } = await response.json() as { id?: string };
    if (!id) throw new Error("Magic Hour did not return a project ID.");
    return { generationId: id, status: GenStatus.PROCESSING };
  }

  async getStatus(generationId: string) {
    const response = await this.request(`/video-projects/${encodeURIComponent(generationId)}`);
    if (response.status === 404) return { generationId, status: GenStatus.FAILED, errorMessage: "The Magic Hour project is no longer available." };
    if (!response.ok) throw new Error(`Magic Hour status check failed (HTTP ${response.status}).`);
    const project = await response.json() as { status: string; downloads?: { url: string }[] };
    if (project.status === "error" || project.status === "canceled") {
      return { generationId, status: GenStatus.FAILED, errorMessage: "Magic Hour could not finish this video." };
    }
    if (project.status !== "complete") return { generationId, status: GenStatus.PROCESSING };

    const download = project.downloads?.[0]?.url;
    if (!download) return { generationId, status: GenStatus.FAILED, errorMessage: "Magic Hour returned no video download." };
    const url = new URL(download);
    if (url.protocol !== "https:" || !(
      url.hostname.endsWith(".magichour.ai") || url.hostname.endsWith(".cloudfront.net") ||
      url.hostname.endsWith(".amazonaws.com")
    )) {
      return { generationId, status: GenStatus.FAILED, errorMessage: "Magic Hour returned an unsupported media URL." };
    }
    const file = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(60_000) });
    if (!file.ok) throw new Error("Unable to download the completed Magic Hour video.");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.subarray(4, 8).toString() !== "ftyp") {
      return { generationId, status: GenStatus.FAILED, errorMessage: "Magic Hour returned invalid MP4 data." };
    }
    const { path } = await storage.upload(bytes, { filename: "video.mp4", contentType: "video/mp4", folder: "generations" });
    return { generationId, status: GenStatus.SUCCEEDED, resultUrl: `/api/media/${path.split("/").at(-1)}` };
  }
}
