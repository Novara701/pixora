export type ProviderType = "image" | "video" | "both";

export const GenStatus = {
  QUEUED: "queued",
  PROCESSING: "processing",
  SUCCEEDED: "succeeded",
  FAILED: "failed",
  CANCELLED: "cancelled",
} as const;
export type GenStatus = typeof GenStatus[keyof typeof GenStatus];

export interface ImageGenerationParams {
  prompt: string;
  negativePrompt?: string | null;
  model: string;
  aspectRatio: string;
  quality: string;
  style?: string | null;
  referenceImage?: { buffer: Buffer; filename: string; contentType: string } | null;
  width?: number;
  height?: number;
}

export interface VideoGenerationParams {
  prompt: string;
  model: string;
  duration: number;
  resolution: string;
  aspectRatio: string;
  cameraMovement?: string | null;
  motionIntensity?: string | null;
  style?: string | null;
  referenceImage?: { buffer: Buffer; filename: string; contentType: string } | null;
}

export interface ProviderGenerationResponse {
  generationId: string;
  status: GenStatus;
  resultUrl?: string | null;
  thumbnailUrl?: string | null;
  errorMessage?: string | null;
  expiresAt?: string | null;
}

export interface GenerationStatusResponse {
  generationId: string;
  status: GenStatus;
  resultUrl?: string | null;
  thumbnailUrl?: string | null;
  errorMessage?: string | null;
  progress?: number | null;
}

export interface AIProvider {
  id: string;
  name: string;
  type: ProviderType;
  enabled: boolean;
  apiKeyConfigured: boolean;
  models: string[];

  supportsImage(): boolean;
  supportsVideo(): boolean;
  generateImage(params: ImageGenerationParams): Promise<ProviderGenerationResponse>;
  generateVideo(params: VideoGenerationParams): Promise<ProviderGenerationResponse>;
  getStatus(generationId: string): Promise<GenerationStatusResponse>;
  cancel?(generationId: string): Promise<void>;
}

export interface ProviderRegistryEntry {
  provider: AIProvider;
  config: {
    id: string;
    name: string;
    type: ProviderType;
    enabled: boolean;
    apiKeyConfigured: boolean;
    priority: number;
    models: string[];
  };
}
