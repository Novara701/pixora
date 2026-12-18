import { repo } from "@/lib/db";
import { addCredits, deductCredits, getCreditCost } from "@/lib/credits";
import { storage } from "@/lib/storage";
import { getProviders, getProvider } from "@/lib/ai/registry";
import "@/lib/ai/register";
import { MOTION_DURATION, MOTION_MODEL, MOTION_PROVIDER } from "@/lib/ai/motion-model";
import { MAGIC_HOUR_PROVIDER, MAGIC_HOUR_VIDEO_MODEL, MAGIC_HOUR_VIDEO_DURATION } from "@/lib/ai/magic-hour-model";
import { POLLINATIONS_IMAGE_MODEL, POLLINATIONS_VIDEO_MODEL, POLLINATIONS_VIDEO_DURATIONS, POLLINATIONS_VIDEO_RATIOS, CLASSIC_IMAGE_PROVIDER, CLASSIC_IMAGE_MODEL } from "@/lib/ai/pollinations-models";
import { type ImageGenerationParams, type VideoGenerationParams, type ProviderGenerationResponse, GenStatus } from "@/lib/ai/provider";
import { type Generation, type GenerationCreateInput } from "@/types";

export class GenerationRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export class GenerationService {
  private statusRequests = new Map<string, Promise<Generation>>();

  async submit(input: GenerationCreateInput, userId: string): Promise<Generation> {
    const providers = await getProviders();
    const selected = providers.find(({ config, provider }) =>
      (input.provider === config.id || (!input.provider && config.id === (input.type === "image" ? CLASSIC_IMAGE_PROVIDER : MOTION_PROVIDER))) &&
      config.enabled && provider.enabled &&
      (input.type === "video" ? provider.supportsVideo() : provider.supportsImage()));
    if (!selected) {
      throw new GenerationRequestError("No live provider is configured for this request. Ask your Pixora administrator to connect a provider.", 503);
    }
    const { provider } = selected;
    const matchedProviderId = provider.id;
    if (matchedProviderId === CLASSIC_IMAGE_PROVIDER) {
      if (input.referenceImage) {
        throw new GenerationRequestError("The free image model supports text prompts. Remove your reference image or select Seedream.", 400);
      }
      input = { ...input, model: CLASSIC_IMAGE_MODEL, quality: undefined };
    } else if (matchedProviderId === MOTION_PROVIDER) {
      const aspectRatio = input.aspectRatio ?? "16:9";
      if (!POLLINATIONS_VIDEO_RATIOS.some((ratio) => ratio === aspectRatio)) {
        throw new GenerationRequestError("Choose a 16:9 or 9:16 frame for the motion card.", 400);
      }
      input = { ...input, model: MOTION_MODEL, aspectRatio, duration: MOTION_DURATION, resolution: undefined, quality: undefined };
    } else if (matchedProviderId === MAGIC_HOUR_PROVIDER) {
      if (input.referenceImage) throw new GenerationRequestError("Magic Hour trial videos use a text prompt.", 400);
      const aspectRatio = input.aspectRatio ?? "16:9";
      if (!POLLINATIONS_VIDEO_RATIOS.some((ratio) => ratio === aspectRatio)) {
        throw new GenerationRequestError("Choose a 16:9 or 9:16 frame for Magic Hour.", 400);
      }
      input = { ...input, model: MAGIC_HOUR_VIDEO_MODEL, aspectRatio, duration: MAGIC_HOUR_VIDEO_DURATION, resolution: "480p" };
    } else if (matchedProviderId === "demo") {
      const isVideo = input.type === "video";
      if (isVideo) {
        const requestedRatio = input.aspectRatio ?? "16:9";
        const requestedDuration = input.duration ?? 8;
        if (!POLLINATIONS_VIDEO_RATIOS.some((ratio) => ratio === requestedRatio) ||
          !POLLINATIONS_VIDEO_DURATIONS.some((duration) => duration === requestedDuration)) {
          throw new GenerationRequestError("Veo requires a 16:9 or 9:16 frame and a duration of 4, 6, or 8 seconds.", 400);
        }
        input = { ...input, model: POLLINATIONS_VIDEO_MODEL, aspectRatio: requestedRatio, duration: requestedDuration, resolution: undefined, quality: undefined };
      } else {
        input = { ...input, model: POLLINATIONS_IMAGE_MODEL, quality: "hd" };
      }
    } else if (!provider.models.includes(input.model)) {
      throw new GenerationRequestError("Choose a model supported by the selected provider.", 400);
    }

    // Compute credit cost.
    const costKey = input.type === "video"
      ? (input.quality === "4k" || input.quality === "hd" ? "video_4k" : Number(input.duration) >= 8 ? "video_hd" : "video_standard")
      : (input.quality === "hd" ? "image_hd" : input.quality === "ultra" ? "image_ultra" : "image_standard");
    const creditsCost = [CLASSIC_IMAGE_PROVIDER, MOTION_PROVIDER, MAGIC_HOUR_PROVIDER].includes(matchedProviderId) ? 0 : getCreditCost(costKey);

    // Deduct credits before generation.
    if (creditsCost > 0) {
      const deduction = await deductCredits(userId, creditsCost, `${input.type} generation (${matchedProviderId})`);
      if (!deduction.ok) {
        throw new GenerationRequestError(`Insufficient credits. Required ${creditsCost}, have ${deduction.balance}.`, 402);
      }
    }

    let generation: Generation | undefined;
    try {
      // Handle reference image upload.
      let referenceImage: ImageGenerationParams["referenceImage"] | VideoGenerationParams["referenceImage"] | undefined;
      let referenceImageUrl: string | null = null;
      if (input.referenceImage) {
        const buffer = await input.referenceImage.arrayBuffer();
        const uploaded = await storage.upload(Buffer.from(buffer), {
          filename: input.referenceImage.name,
          contentType: input.referenceImage.type,
          folder: "references",
        });
        referenceImageUrl = uploaded.url;
        referenceImage = { buffer: Buffer.from(buffer), filename: input.referenceImage.name, contentType: input.referenceImage.type };
      }

      // Create generation record.
      generation = await repo.generations.create({
        userId,
        type: input.type,
        status: GenStatus.QUEUED,
        prompt: input.prompt,
        negativePrompt: input.negativePrompt ?? null,
        model: input.model,
        provider: matchedProviderId,
        aspectRatio: input.aspectRatio ?? null,
        quality: input.quality ?? null,
        duration: input.duration ?? null,
        resolution: input.resolution ?? null,
        cameraMovement: input.cameraMovement ?? null,
        motionIntensity: input.motionIntensity ?? null,
        style: input.style ?? null,
        referenceImageUrl,
        resultUrl: null,
        thumbnailUrl: null,
        creditsCost,
        errorMessage: null,
        startedAt: null,
        completedAt: null,
        isFavorite: false,
        projectId: null,
      });

      // Dispatch to provider.
      await repo.generations.update(generation.id, { status: GenStatus.PROCESSING, startedAt: new Date().toISOString() });

      let result: ProviderGenerationResponse;
      if (input.type === "image") {
        result = await provider.generateImage({
          prompt: input.prompt,
          negativePrompt: input.negativePrompt ?? undefined,
          model: input.model,
          aspectRatio: input.aspectRatio ?? "1:1",
          quality: input.quality ?? "standard",
          style: input.style ?? undefined,
          referenceImage,
          width: undefined,
          height: undefined,
        });
      } else {
        result = await provider.generateVideo({
          prompt: input.prompt,
          model: input.model,
          duration: input.duration ?? 5,
          resolution: input.resolution ?? "1080p",
          aspectRatio: input.aspectRatio ?? "1:1",
          cameraMovement: input.cameraMovement ?? undefined,
          motionIntensity: input.motionIntensity ?? undefined,
          style: input.style ?? undefined,
          referenceImage,
        });
      }

      if (result.status === GenStatus.FAILED || result.status === GenStatus.CANCELLED ||
        (result.status === GenStatus.SUCCEEDED && !result.resultUrl)) {
        throw new Error(result.errorMessage ?? "The provider did not return usable media.");
      }
      const finalStatus = result.status;
      const finished = finalStatus === GenStatus.SUCCEEDED;
      await repo.generations.update(generation.id, {
        status: finalStatus,
        providerGenerationId: finished ? null : result.generationId,
        resultUrl: result.resultUrl ?? null,
        thumbnailUrl: result.thumbnailUrl ?? null,
        errorMessage: result.errorMessage ?? null,
        completedAt: finished ? new Date().toISOString() : null,
      });
    } catch (err) {
      if (generation) await repo.generations.update(generation.id, {
        status: GenStatus.FAILED,
        errorMessage: err instanceof Error ? err.message : String(err),
        completedAt: new Date().toISOString(),
      });
      // Refund credits on failure.
      if (creditsCost > 0) await addCredits(userId, creditsCost, `Refund: failed ${input.type} generation`, generation?.id);
      if (!generation) throw err;
    }

    return await repo.generations.findById(generation.id) ?? generation;
  }

  async getStatus(generationId: string, userId: string) {
    const generation = await repo.generations.findById(generationId);
    if (!generation) throw new Error("Generation not found.");
    if (generation.userId !== userId) throw new Error("Unauthorized.");

    // If terminal, return stored state.
    if (generation.status === GenStatus.SUCCEEDED || generation.status === GenStatus.FAILED || generation.status === GenStatus.CANCELLED) {
      return generation;
    }

    if (!generation.providerGenerationId) return generation;

    const pending = this.statusRequests.get(generationId);
    if (pending) return pending;
    const request = this.refreshStatus(generation);
    this.statusRequests.set(generationId, request);
    try {
      return await request;
    } finally {
      this.statusRequests.delete(generationId);
    }
  }

  private async refreshStatus(generation: Generation) {
    const provider = await getProvider(generation.provider);
    if (!provider || !generation.providerGenerationId) return generation;

    const status = await provider.getStatus(generation.providerGenerationId).catch(() => null);
    if (!status || status.status === GenStatus.PROCESSING || status.status === GenStatus.QUEUED) {
      return generation;
    }
    const succeeded = status.status === GenStatus.SUCCEEDED && Boolean(status.resultUrl);
    const updated = await repo.generations.update(generation.id, {
      status: succeeded ? GenStatus.SUCCEEDED : GenStatus.FAILED,
      resultUrl: succeeded ? status.resultUrl : null,
      thumbnailUrl: succeeded ? status.thumbnailUrl ?? null : null,
      completedAt: new Date().toISOString(),
      errorMessage: succeeded ? null : status.errorMessage ?? "The provider did not return usable media.",
    });
    if (updated && !succeeded && generation.creditsCost > 0) {
      await addCredits(generation.userId, generation.creditsCost, "Refund: failed video generation", generation.id);
    }
    return updated ?? generation;
  }

  async listForUser(userId: string): Promise<Generation[]> {
    return repo.generations.findBy((g) => g.userId === userId);
  }

  async deleteForUser(generationId: string, userId: string): Promise<boolean> {
    const generation = await repo.generations.findById(generationId);
    if (!generation || generation.userId !== userId) return false;
    if (generation.resultUrl && !generation.resultUrl.startsWith("http")) {
      // attempt to delete local file
    }
    return repo.generations.delete(generationId);
  }

  async toggleFavorite(generationId: string, userId: string): Promise<boolean> {
    const generation = await repo.generations.findById(generationId);
    if (!generation || generation.userId !== userId) return false;
    await repo.generations.update(generationId, { isFavorite: !generation.isFavorite });
    const updated = await repo.generations.findById(generationId);
    return !!updated?.isFavorite;
  }

  async listProviders() {
    return getProviders();
  }
}

export const generationService = new GenerationService();
