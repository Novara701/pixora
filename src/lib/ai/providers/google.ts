import { type AIProvider, type ImageGenerationParams, type VideoGenerationParams, type ProviderGenerationResponse, type GenerationStatusResponse, GenStatus } from "@/lib/ai/provider";

export class GoogleProvider implements AIProvider {
  id = "google";
  name = "Google (Imagen / Veo)";
  type: "image" | "video" | "both" = "both";
  enabled = false;
  apiKeyConfigured = false;
  models = ["imagen-3.0-generate-001", "veo-2.0-generate-001"];

  private apiKey: string | null;

  constructor(config: { apiKey?: string | null; endpoint?: string | null }) {
    this.apiKey = config.apiKey ?? process.env.GOOGLE_API_KEY ?? null;
    this.enabled = !!this.apiKey;
    this.apiKeyConfigured = !!this.apiKey;
  }

  supportsImage() { return true; }
  supportsVideo() { return true; }

  private requireKey() {
    if (!this.apiKey) throw new Error("Google API key is not configured. Add GOOGLE_API_KEY to your environment variables.");
  }

  private baseURL() {
    return "https://generativelanguage.googleapis.com/v1beta";
  }

  async generateImage(params: ImageGenerationParams): Promise<ProviderGenerationResponse> {
    this.requireKey();
    const model = params.model || "imagen-3.0-generate-001";
    const res = await fetch(`${this.baseURL()}/models/${model}:generateImages?key=${this.apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: params.prompt,
        ...(params.negativePrompt ? { negativePrompt: params.negativePrompt } : {}),
        ...(params.aspectRatio ? { aspectRatio: this.imagenAspect(params.aspectRatio) } : {}),
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Google image generation failed (${res.status}): ${text}`);
    }
    const data = await res.json() as { generatedImages?: Array<{ image: { bytes?: string | null } }> };
    const b64 = data.generatedImages?.[0]?.image?.bytes ?? null;
    if (!b64) throw new Error("Google returned no image data.");
    const buffer = Buffer.from(b64, "base64");
    // In a production deployment, upload this buffer to storage and return a public URL.
    return { generationId: `google-img-${Date.now()}`, status: GenStatus.SUCCEEDED, resultUrl: `data:image/png;base64,${b64}`, thumbnailUrl: `data:image/png;base64,${b64}` };
  }

  async generateVideo(params: VideoGenerationParams): Promise<ProviderGenerationResponse> {
    this.requireKey();
    // Veo is asynchronous: submit an operation, then poll getStatus.
    const model = params.model || "veo-2.0-generate-001";
    const res = await fetch(`${this.baseURL()}/models/${model}:generateVideos?key=${this.apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: params.prompt,
        ...(params.duration ? { durationSeconds: params.duration } : {}),
        ...(params.resolution ? { resolution: params.resolution } : {}),
        ...(params.aspectRatio ? { aspectRatio: this.imagenAspect(params.aspectRatio) } : {}),
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Google video generation failed (${res.status}): ${text}`);
    }
    const data = await res.json() as { name?: string | null };
    return {
      generationId: data.name ?? `google-vid-${Date.now()}`,
      status: GenStatus.PROCESSING,
      resultUrl: null,
      thumbnailUrl: null,
    };
  }

  async getStatus(generationId: string): Promise<GenerationStatusResponse> {
    this.requireKey();
    // Poll the Google operation.
    const res = await fetch(`${this.baseURL()}/${generationId}?key=${this.apiKey}`);
    if (!res.ok) {
      return { generationId, status: GenStatus.FAILED, errorMessage: "Failed to poll generation status." };
    }
    const data = await res.json() as { done?: boolean; response?: { videos?: Array<{ video: { cloudStoragePath?: string | null } }> }; error?: { message?: string } };
    if (data.error) return { generationId, status: GenStatus.FAILED, errorMessage: data.error.message };
    if (data.done && data.response?.videos?.[0]?.video?.cloudStoragePath) {
      return { generationId, status: GenStatus.SUCCEEDED, resultUrl: data.response.videos[0].video.cloudStoragePath, progress: 100 };
    }
    return { generationId, status: GenStatus.PROCESSING, progress: 50 };
  }

  private imagenAspect(aspectRatio: string): string {
    switch (aspectRatio) {
      case "1:1": return "1:1";
      case "16:9": return "16:9";
      case "9:16": return "9:16";
      case "4:3": return "4:3";
      case "3:4": return "3:4";
      default: return "1:1";
    }
  }
}
