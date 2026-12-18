import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { GenerationRequestError, generationService } from "@/lib/ai/service";
import { MAX_PROMPT_LENGTH } from "@/lib/generation-draft";
import { type GenerationCreateInput } from "@/types";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const favorites = searchParams.get("favorites");

    let generations = await generationService.listForUser(user.id);
    if (status) generations = generations.filter((g) => g.status === status);
    if (type) generations = generations.filter((g) => g.type === type);
    if (favorites === "true") generations = generations.filter((g) => g.isFavorite);

    return NextResponse.json({ generations });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load generations." }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    let prompt: string | null = null;
    let type = "image";
    let model = "pixora-demo-image";
    let provider = "";
    let aspectRatio: string | undefined;
    let quality = "standard";
    let negativePrompt: string | undefined;
    let duration: number | undefined;
    let resolution: string | undefined;
    let cameraMovement: string | undefined;
    let motionIntensity: string | undefined;
    let style: string | undefined;
    let referenceImage: File | null = null;

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      prompt = formData.get("prompt") as string;
      type = (formData.get("type") as string) || "image";
      model = formData.get("model") as string || "pixora-demo-image";
      provider = (formData.get("provider") as string) || "";
      aspectRatio = (formData.get("aspectRatio") as string) || undefined;
      quality = (formData.get("quality") as string) || "standard";
      negativePrompt = (formData.get("negativePrompt") as string) || undefined;
      duration = formData.get("duration") ? Number(formData.get("duration")) : undefined;
      resolution = (formData.get("resolution") as string) || undefined;
      cameraMovement = (formData.get("cameraMovement") as string) || undefined;
      motionIntensity = (formData.get("motionIntensity") as string) || undefined;
      style = (formData.get("style") as string) || undefined;
      referenceImage = formData.get("referenceImage") as File | null;
    } else {
      const body = await req.json();
      prompt = body.prompt;
      type = body.type || "image";
      model = body.model || "pixora-demo-image";
      provider = body.provider || "";
      aspectRatio = body.aspectRatio || undefined;
      quality = body.quality || "standard";
      negativePrompt = body.negativePrompt;
      duration = body.duration;
      resolution = body.resolution;
      cameraMovement = body.cameraMovement;
      motionIntensity = body.motionIntensity;
      style = body.style;
    }

    if (typeof prompt !== "string" || prompt.trim().length < 3 || prompt.trim().length > MAX_PROMPT_LENGTH) {
      return NextResponse.json({ error: `Prompt must be 3–${MAX_PROMPT_LENGTH} characters.` }, { status: 400 });
    }
    if (type !== "image" && type !== "video") {
      return NextResponse.json({ error: "Choose image or video." }, { status: 400 });
    }
    if (referenceImage && (
      typeof referenceImage === "string" || referenceImage.size > 10 * 1024 * 1024 ||
      (referenceImage.size > 0 && !["image/jpeg", "image/png", "image/webp"].includes(referenceImage.type))
    )) {
      return NextResponse.json({ error: "Upload a JPEG, PNG, or WebP reference up to 10 MB." }, { status: 400 });
    }

    const input: GenerationCreateInput = {
      type: type as "image" | "video",
      prompt: prompt.trim(),
      negativePrompt,
      model,
      provider,
      aspectRatio,
      quality,
      duration,
      resolution,
      cameraMovement,
      motionIntensity,
      style,
      referenceImage: referenceImage && referenceImage.size > 0 ? (referenceImage as File) : null,
    };

    const generation = await generationService.submit(input, user.id);
    return NextResponse.json({ generation }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed.";
    const status = err instanceof GenerationRequestError ? err.status : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
