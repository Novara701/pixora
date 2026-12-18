import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", compactDisplay: "short" }).format(n);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trim()}…`;
}

export const CREDIT_COSTS: Record<string, number> = {
  image_standard: 1,
  image_hd: 3,
  image_ultra: 5,
  video_standard: 10,
  video_hd: 18,
  video_4k: 30,
  upscale: 2,
  variation: 1,
  background_replace: 2,
  object_removal: 2,
  enhance: 2,
};

export const DEFAULT_PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    interval: "month",
    credits: 50,
    description: "Get started with Pixora AI.",
    features: ["50 credits per month", "Standard image generation", "Public gallery access"],
    popular: false,
  },
  {
    id: "starter",
    name: "Starter",
    price: 12,
    interval: "month",
    credits: 500,
    description: "For hobbyists and early creators.",
    features: ["500 credits per month", "HD image generation", "Standard video generation", "Private creations"],
    popular: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: 29,
    interval: "month",
    credits: 2000,
    description: "For serious creators and professionals.",
    features: ["2,000 credits per month", "Ultra image quality", "HD & 4K video generation", "Creative Studio tools", "Priority processing"],
    popular: true,
  },
  {
    id: "studio",
    name: "Studio",
    price: 79,
    interval: "month",
    credits: 7500,
    description: "For studios and production teams.",
    features: ["7,500 credits per month", "All quality tiers", "Unlimited video extensions", "Team workspace", "Commercial license"],
    popular: false,
  },
] as const;

export const ASPECT_RATIOS = [
  { label: "Square", value: "1:1", w: 1, h: 1 },
  { label: "Landscape", value: "16:9", w: 16, h: 9 },
  { label: "Portrait", value: "9:16", w: 9, h: 16 },
  { label: "4:3", value: "4:3", w: 4, h: 3 },
  { label: "3:4", value: "3:4", w: 3, h: 4 },
] as const;

export const IMAGE_QUALITIES = [
  { label: "Standard", value: "standard", costKey: "image_standard" },
  { label: "HD", value: "hd", costKey: "image_hd" },
  { label: "Ultra", value: "ultra", costKey: "image_ultra" },
] as const;

export const VIDEO_DURATIONS = [
  { label: "5 seconds", value: "5", costKey: "video_standard" },
  { label: "10 seconds", value: "10", costKey: "video_hd" },
] as const;

export const CAMERA_MOVEMENTS = [
  { label: "None", value: "static" },
  { label: "Slow Zoom", value: "zoom_in" },
  { label: "Slow Pullback", value: "zoom_out" },
  { label: "Pan Left", value: "pan_left" },
  { label: "Pan Right", value: "pan_right" },
  { label: "Tilt Up", value: "tilt_up" },
  { label: "Tilt Down", value: "tilt_down" },
] as const;

export const MOTION_INTENSITY = [
  { label: "Subtle", value: "low" },
  { label: "Moderate", value: "medium" },
  { label: "Dynamic", value: "high" },
] as const;
