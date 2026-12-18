import { type AIProvider, type ImageGenerationParams, type VideoGenerationParams, type ProviderGenerationResponse, type GenerationStatusResponse, GenStatus } from "@/lib/ai/provider";

export class RunwayProvider implements AIProvider {
  id = "runway";
  name = "Runway";
  type: "image" | "video" | "both" = "video";
  enabled = false;
  apiKeyConfigured = false;
  models = ["gen-3-alpha", "gen-3-alpha-turbo"];

  private apiKey: string | null;

  constructor(config: { apiKey?: string | null; endpoint?: string | null }) {
    this.apiKey = config.apiKey ?? process.env.RUNWAY_API_KEY ?? null;
    this.enabled = !!this.apiKey;
    this.apiKeyConfigured = !!this.apiKey;
  }

  supportsImage() { return false; }
  supportsVideo() { return true; }

  private requireKey() {
    if (!this.apiKey) throw new Error("Runway API key is not configured. Add RUNWAY_API_KEY to your environment variables.");
  }

  async generateImage(): Promise<ProviderGenerationResponse> {
    throw new Error("Runway provider does not support image generation.");
  }

  async generateVideo(params: VideoGenerationParams): Promise<ProviderGenerationResponse> {
    this.requireKey();
    const endpoint = process.env.RUNWAY_API_BASE ?? "https://api.runwayml.com/v1";
    const res = await fetch(`${endpoint}/generations`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: params.model || "gen-3-alpha-turbo",
        promptText: params.prompt,
        ...(params.duration ? { duration: params.duration } : {}),
        ...(params.referenceImage ? { imageUrl: `data:${params.referenceImage.contentType};base64,${Buffer.from(params.referenceImage.buffer).toString("base64")}` } : {}),
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Runway video generation failed (${res.status}): ${text}`);
    }
    const data = await res.json() as { id?: string | null };
    return {
      generationId: data.id ?? `runway-${Date.now()}`,
      status: GenStatus.PROCESSING,
      resultUrl: null,
      thumbnailUrl: null,
    };
  }

  async getStatus(generationId: string): Promise<GenerationStatusResponse> {
    this.requireKey();
    const endpoint = process.env.RUNWAY_API_BASE ?? "https://api.runwayml.com/v1";
    const res = await fetch(`${endpoint}/generations/${generationId}`, {
      headers: { "Authorization": `Bearer ${this.apiKey}` },
    });
    if (!res.ok) {
      return { generationId, status: GenStatus.FAILED, errorMessage: "Failed to poll generation status." };
    }
    const data = await res.json() as { status?: string | null; url?: string | null; thumbnailUrl?: string | null };
    const map: Record<string, GenStatus> = {
      pending: GenStatus.QUEUED,
      running: GenStatus.PROCESSING,
      succeeded: GenStatus.SUCCEEDED,
      failed: GenStatus.FAILED,
      cancelled: GenStatus.CANCELLED,
    };
    return {
      generationId,
      status: map[data.status ?? ""] ?? GenStatus.PROCESSING,
      resultUrl: data.url ?? null,
      thumbnailUrl: data.thumbnailUrl ?? null,
      progress: data.status === "succeeded" ? 100 : data.status === "failed" ? null : 50,
    };
  }
}
