export type UserRole = "user" | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  image?: string | null;
  role: UserRole;
  provider: "email" | "google";
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  user: User;
  token: string;
}

export interface CreditAccount {
  id: string;
  userId: string;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  updatedAt: string;
}

export interface CreditTransaction {
  id: string;
  userId: string;
  type: "earn" | "spend";
  amount: number;
  description: string;
  referenceId?: string | null;
  referenceType?: string | null;
  createdAt: string;
}

export type GenerationType = "image" | "video";
export type GenerationStatus = "queued" | "processing" | "succeeded" | "failed" | "cancelled";

export interface Generation {
  id: string;
  userId: string;
  type: GenerationType;
  status: GenerationStatus;
  prompt: string;
  negativePrompt?: string | null;
  model: string;
  provider: string;
  providerGenerationId?: string | null;
  aspectRatio: string | null;
  quality: string | null;
  duration: number | null;
  resolution: string | null;
  cameraMovement: string | null;
  motionIntensity: string | null;
  style: string | null;
  referenceImageUrl: string | null;
  resultUrl: string | null;
  thumbnailUrl: string | null;
  creditsCost: number;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isFavorite: boolean;
  projectId: string | null;
}

export interface GenerationCreateInput {
  type: GenerationType;
  prompt: string;
  negativePrompt?: string;
  model: string;
  provider: string;
  aspectRatio?: string;
  quality?: string;
  duration?: number;
  resolution?: string;
  cameraMovement?: string;
  motionIntensity?: string;
  style?: string;
  referenceImage?: File | null;
}

export interface GenerationResult {
  id: string;
  status: GenerationStatus;
  resultUrl?: string | null;
  thumbnailUrl?: string | null;
  errorMessage?: string | null;
}

export interface ProviderConfig {
  id: string;
  name: string;
  type: "image" | "video" | "both";
  enabled: boolean;
  apiKeyConfigured: boolean;
  priority: number;
  models: string[];
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  interval: "month" | "year";
  credits: number;
  description: string;
  features: string[];
  popular: boolean;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProvider {
  id: string;
  name: string;
  type: "image" | "video";
  endpoint?: string | null;
  apiKey?: string | null;
  enabled: boolean;
  models: string[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}
