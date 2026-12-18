import { GenStatus, type AIProvider, type ImageGenerationParams } from "@/lib/ai/provider";
import { OPENAI_IMAGE_MODEL } from "@/lib/ai/openai-image-model";
import { storage } from "@/lib/storage";

const IMAGE_SIZES: Record<string, string> = {
  "1:1": "1024x1024", "16:9": "1536x864", "9:16": "864x1536",
  "4:3": "1280x960", "3:4": "960x1280",
};

export class OpenAIImageProvider implements AIProvider {
  id = "openai";
  name = "OpenAI GPT Image";
  type = "image" as const;
  enabled: boolean;
  apiKeyConfigured: boolean;
  models = [OPENAI_IMAGE_MODEL];
  private apiKey: string | undefined;

  constructor(config: { apiKey?: string | null }) {
    this.apiKey = config.apiKey ?? process.env.OPENAI_API_KEY;
    this.enabled = this.apiKeyConfigured = Boolean(this.apiKey);
  }

  supportsImage() { return true; }
  supportsVideo() { return false; }

  async generateImage(params: ImageGenerationParams) {
    if (!this.apiKey) throw new Error("OpenAI image generation requires an API key.");
    const prompt = [params.prompt, params.style && `Style: ${params.style}.`, params.negativePrompt && `Avoid: ${params.negativePrompt}.`].filter(Boolean).join("\n");
    const fields = {
      model: OPENAI_IMAGE_MODEL, prompt,
      size: IMAGE_SIZES[params.aspectRatio] ?? "1024x1024",
      quality: params.quality === "ultra" ? "high" : "medium",
      output_format: "webp",
    };
    const reference = params.referenceImage;
    const headers = new Headers({ Authorization: `Bearer ${this.apiKey}` });
    let body: BodyInit;
    if (reference) {
      const form = new FormData();
      for (const [key, value] of Object.entries(fields)) form.set(key, value);
      form.set("image[]", new Blob([Uint8Array.from(reference.buffer)], { type: reference.contentType }), reference.filename);
      body = form;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(fields);
    }
    const res = await fetch(`https://api.openai.com/v1/images/${reference ? "edits" : "generations"}`, {
      method: "POST", headers, body, cache: "no-store", signal: AbortSignal.timeout(120_000),
    });
    if (res.status === 401 || res.status === 403) throw new Error("OpenAI rejected the API key or model access.");
    if (res.status === 429) throw new Error("OpenAI usage is limited. Check the account’s API quota and billing.");
    if (!res.ok) throw new Error(`OpenAI could not render this image (HTTP ${res.status}).`);
    const data = await res.json() as { data?: { b64_json?: string }[] };
    const image = Buffer.from(data.data?.[0]?.b64_json ?? "", "base64");
    if (image.subarray(0,4).toString() !== "RIFF" || image.subarray(8,12).toString() !== "WEBP") {
      throw new Error("OpenAI returned no usable image.");
    }
    const { path } = await storage.upload(image, { filename: "image.webp", contentType: "image/webp", folder: "generations" });
    const url = `/api/media/${path.split("/").at(-1)}`;
    return { generationId: url, status: GenStatus.SUCCEEDED, resultUrl: url, thumbnailUrl: url };
  }

  async generateVideo(): Promise<never> { throw new Error("GPT Image creates and edits images."); }
  async getStatus(generationId: string) { return { generationId, status: GenStatus.FAILED }; }
}
