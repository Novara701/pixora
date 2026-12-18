import { randomInt } from "node:crypto";
import { storage } from "@/lib/storage";
import { GenStatus, type AIProvider, type ImageGenerationParams, type VideoGenerationParams } from "@/lib/ai/provider";
import { POLLINATIONS_IMAGE_MODEL, POLLINATIONS_VIDEO_MODEL, CLASSIC_IMAGE_PROVIDER, CLASSIC_IMAGE_MODEL } from "@/lib/ai/pollinations-models";

const API = "https://gen.pollinations.ai";
const IMAGE_RATIOS: Record<string, [number, number]> = {
  "1:1": [1, 1],
  "16:9": [16, 9],
  "9:16": [9, 16],
  "4:3": [4, 3],
  "3:4": [3, 4],
};
const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp",
};
const STYLES: Record<string, string> = {
  cinematic: "cinematic composition and intentional lighting",
  anime: "anime illustration with expressive linework and deliberate color",
  product: "editorial product photography with controlled reflections and a clean composition",
  "3d": "3D render with physically plausible materials and lighting",
};
const CAMERA: Record<string, string> = {
  static: "a steady, locked-off camera",
  zoom_in: "a slow camera push in",
  zoom_out: "a slow camera pullback",
  pan_left: "a smooth pan left",
  pan_right: "a smooth pan right",
  tilt_up: "a smooth tilt up",
  tilt_down: "a smooth tilt down",
};

function imageContentType(bytes: Buffer) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (bytes[0] === 0x89 && bytes.subarray(1, 4).toString() === "PNG") return "image/png";
  return null;
}

class PollinationsRequestError extends Error {
  constructor(readonly status: number) {
    super(`Pollinations could not complete the request (HTTP ${status}).`);
  }
}

function imageSize(aspectRatio: string, longestSide = 2048) {
  const [width, height] = IMAGE_RATIOS[aspectRatio] ?? IMAGE_RATIOS["1:1"];
  const scale = longestSide / Math.max(width, height);
  return [Math.round(width * scale / 2) * 2, Math.round(height * scale / 2) * 2];
}

function describeImage(params: ImageGenerationParams) {
  return [
    params.prompt,
    params.style && STYLES[params.style] ? `Visual treatment: ${STYLES[params.style]}.` : "",
    params.negativePrompt ? `Avoid in the image: ${params.negativePrompt}.` : "",
  ].filter(Boolean).join("\n");
}

async function saveImage(bytes: Buffer) {
  const type = imageContentType(bytes);
  if (!type) throw new Error("Pollinations returned invalid image data.");
  const extension = IMAGE_EXTENSIONS[type];
  const { path } = await storage.upload(bytes, { filename: `image.${extension}`, contentType: type, folder: "generations" });
  const url = `/api/media/${path.split("/").at(-1)}`;
  return { generationId: url, status: GenStatus.SUCCEEDED, resultUrl: url, thumbnailUrl: url };
}

export class PollinationsClassicProvider implements AIProvider {
  id = CLASSIC_IMAGE_PROVIDER;
  name = "Pollinations Classic";
  type = "image" as const;
  enabled = true;
  apiKeyConfigured = false;
  models = [CLASSIC_IMAGE_MODEL];

  supportsImage() { return true; }
  supportsVideo() { return false; }

  async generateImage(params: ImageGenerationParams) {
    const prompt = describeImage(params);
    const [width, height] = imageSize(params.aspectRatio, 768);
    const query = new URLSearchParams({ width: String(width), height: String(height) });
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${query}`;
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
    if (response.status === 429) {
      throw new Error("The free image service allows one render every 45 seconds per IP. Wait briefly, then retry.");
    }
    if (!response.ok) throw new Error(`The free image service could not render this image (HTTP ${response.status}).`);
    return saveImage(Buffer.from(await response.arrayBuffer()));
  }

  async generateVideo(): Promise<never> { throw new Error("Pollinations Classic only supports images."); }

  async getStatus(generationId: string) {
    return { generationId, status: GenStatus.FAILED };
  }
}

export class PollinationsProvider implements AIProvider {
  // Keep the provider ID for existing records and API clients.
  id = "demo";
  name = "Pollinations";
  type = "both" as const;
  enabled: boolean;
  apiKeyConfigured: boolean;
  models = [POLLINATIONS_IMAGE_MODEL, POLLINATIONS_VIDEO_MODEL];

  private apiKey: string | undefined;

  constructor(config: { apiKey?: string | null }) {
    this.apiKey = config.apiKey ?? process.env.POLLINATIONS_API_KEY;
    this.enabled = this.apiKeyConfigured = Boolean(this.apiKey);
  }

  supportsImage() { return true; }
  supportsVideo() { return true; }

  private async request(url: string | URL, options: RequestInit = {}) {
    if (!this.apiKey) throw new Error("Generation is unavailable until a Pollinations API key is configured.");
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${this.apiKey}`);
    const response = await fetch(url, {
      ...options,
      headers,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) {
      const status = response.status;
      if (status === 401 || status === 403) throw new Error("Pollinations rejected the credentials or model access.");
      if (status === 402) throw new Error("The Pollinations account has insufficient balance for this render.");
      if (status === 429) throw new Error("Pollinations is rate limiting requests. Try again shortly.");
      throw new PollinationsRequestError(status);
    }
    return response;
  }

  private referenceForm(reference: NonNullable<ImageGenerationParams["referenceImage"]>, field: string) {
    const body = new FormData();
    body.set(field, new Blob([Uint8Array.from(reference.buffer)], { type: reference.contentType }), reference.filename);
    return body;
  }

  async generateImage(params: ImageGenerationParams) {
    const prompt = describeImage(params);
    const [width, height] = imageSize(params.aspectRatio);
    if (params.referenceImage) {
      const body = this.referenceForm(params.referenceImage, "image");
      body.set("model", POLLINATIONS_IMAGE_MODEL);
      body.set("prompt", prompt);
      body.set("size", `${width}x${height}`);
      body.set("response_format", "b64_json");
      const response = await this.request(`${API}/v1/images/edits`, { method: "POST", body });
      const data = await response.json() as { data?: { b64_json?: string }[] };
      const bytes = Buffer.from(data.data?.[0]?.b64_json ?? "", "base64");
      return saveImage(bytes);
    }
    const url = new URL(`/image/${encodeURIComponent(prompt)}`, API);
    url.search = new URLSearchParams({
      model: POLLINATIONS_IMAGE_MODEL, width: String(width), height: String(height), seed: String(randomInt(2 ** 31)),
    }).toString();
    const response = await this.request(url);
    return saveImage(Buffer.from(await response.arrayBuffer()));
  }

  async generateVideo(params: VideoGenerationParams) {
    const prompt = [
      params.prompt,
      params.cameraMovement && CAMERA[params.cameraMovement] ? `Camera: ${CAMERA[params.cameraMovement]}.` : "",
      params.motionIntensity === "low" ? "Keep movement subtle and controlled."
        : params.motionIntensity === "high" ? "Use energetic, clearly readable movement." : "",
    ].filter(Boolean).join("\n");
    const url = new URL(`/video/${encodeURIComponent(prompt)}`, API);
    url.search = new URLSearchParams({
      model: POLLINATIONS_VIDEO_MODEL,
      duration: String(params.duration),
      aspectRatio: params.aspectRatio,
      audio: "false",
      seed: String(randomInt(2 ** 31)),
    }).toString();
    if (params.referenceImage) {
      const response = await this.request("https://media.pollinations.ai/upload", {
        method: "POST", body: this.referenceForm(params.referenceImage, "file"),
      });
      const { url: referenceUrl } = await response.json() as { url?: string };
      if (!referenceUrl || new URL(referenceUrl).origin !== "https://media.pollinations.ai") {
        throw new Error("Pollinations did not return a starting-frame URL.");
      }
      url.searchParams.set("image", referenceUrl);
    }
    const response = await this.request(url, { headers: { Prefer: "respond-async" } });
    if (response.status === 202) {
      const { id } = await response.json() as { id?: string };
      if (!id) throw new Error("Pollinations did not return a video job ID.");
      return { generationId: id, status: GenStatus.PROCESSING };
    }
    return this.saveVideo(response);
  }

  private async saveVideo(response: Response, id?: string) {
    const bytes = Buffer.from(await response.arrayBuffer());
    if (response.headers.get("content-type")?.split(";")[0] !== "video/mp4" || bytes.subarray(4, 8).toString() !== "ftyp") {
      throw new Error("Pollinations returned invalid video data.");
    }
    const { path } = await storage.upload(bytes, { filename: "video.mp4", contentType: "video/mp4", folder: "generations" });
    const url = `/api/media/${path.split("/").at(-1)}`;
    return { generationId: id ?? url, status: GenStatus.SUCCEEDED, resultUrl: url };
  }

  async getStatus(generationId: string) {
    const url = `${API}/v1/jobs/${encodeURIComponent(generationId)}`;
    const response = await this.request(url).catch((error: unknown) => {
      if (error instanceof PollinationsRequestError && (error.status === 404 || error.status === 410)) return null;
      throw error;
    });
    if (!response) return { generationId, status: GenStatus.FAILED, errorMessage: "The video job expired or is no longer available." };
    const { status } = await response.json() as { status: string };
    if (status === "succeeded") return this.saveVideo(await this.request(`${url}/result`), generationId);
    if (status === "failed" || status === "cancelled") {
      return { generationId, status: GenStatus.FAILED, errorMessage: "Pollinations could not render this video. Try adjusting your prompt or starting frame." };
    }
    return { generationId, status: GenStatus.PROCESSING };
  }
}
