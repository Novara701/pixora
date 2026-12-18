import { MotionProvider } from "@/lib/ai/providers/motion";
import { registerProvider } from "@/lib/ai/registry";
import { PollinationsClassicProvider, PollinationsProvider } from "@/lib/ai/providers/pollinations";
import { MagicHourProvider } from "@/lib/ai/providers/magic-hour";
import { OpenAIImageProvider } from "@/lib/ai/providers/openai";
import { GoogleProvider } from "@/lib/ai/providers/google";
import { RunwayProvider } from "@/lib/ai/providers/runway";

registerProvider(PollinationsProvider);
registerProvider(PollinationsClassicProvider);
registerProvider(MagicHourProvider);
registerProvider(OpenAIImageProvider);
registerProvider(GoogleProvider);
registerProvider(RunwayProvider);
registerProvider(MotionProvider);
