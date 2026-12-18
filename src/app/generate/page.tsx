"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/auth-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, Select, Option } from "@/components/ui/inputs";
import { Card, CardContent, CardHeader, CardTitle, Separator } from "@/components/ui/card";
import { Badge } from "@/components/ui/avatar-badge";
import {
  Image as ImageIcon,
  Play,
  Clock,
  RotateCcw,
  Download,
  Heart,
  FileImage,
  LayoutGrid,
  Settings as SettingsIcon,
} from "lucide-react";
import { ASPECT_RATIOS, CAMERA_MOVEMENTS, MOTION_INTENSITY, CREDIT_COSTS } from "@/lib/utils";

import { GENERATION_DRAFT_KEY, GENERATION_RETURN_KEY, MAX_PROMPT_LENGTH, readGenerationDraft, saveGenerationDraft } from "@/lib/generation-draft";
import { POLLINATIONS_IMAGE_MODEL, POLLINATIONS_VIDEO_MODEL, POLLINATIONS_VIDEO_DURATIONS, CLASSIC_IMAGE_PROVIDER, CLASSIC_IMAGE_MODEL } from "@/lib/ai/pollinations-models";
import { MAGIC_HOUR_PROVIDER, MAGIC_HOUR_VIDEO_MODEL, MAGIC_HOUR_VIDEO_DURATION } from "@/lib/ai/magic-hour-model";
import { OPENAI_IMAGE_MODEL } from "@/lib/ai/openai-image-model";
import { MOTION_PROVIDER, MOTION_MODEL, MOTION_DURATION } from "@/lib/ai/motion-model";

type Mode = "image" | "video";

interface GenerationItem {
  id: string;
  status: string;
  providerGenerationId?: string | null;
  prompt: string;
  type: string;
  model: string;
  resultUrl: string | null;
  thumbnailUrl: string | null;
  creditsCost: number;
  createdAt: string;
  isFavorite: boolean;
  aspectRatio: string | null;
  quality: string | null;
  duration: number | null;
  errorMessage: string | null;
}

function GenerateClient() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const userId = user?.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get("mode");
  const [mode, setMode] = useState<Mode>(requestedMode === "video" ? "video" : "image");
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");

  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [videoRatio, setVideoRatio] = useState("16:9");
  const [duration, setDuration] = useState(8);
  const [availableProviders, setAvailableProviders] = useState<string[] | null>(null);
  const [imageProvider, setImageProvider] = useState(CLASSIC_IMAGE_PROVIDER);
  const [videoProvider, setVideoProvider] = useState(MOTION_PROVIDER);
  const [cameraMovement, setCameraMovement] = useState("static");
  const [motionIntensity, setMotionIntensity] = useState("medium");
  const [style, setStyle] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referenceUrl, setReferenceUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generations, setGenerations] = useState<GenerationItem[]>([]);
  const [pollingIds, setPollingIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");

  const isVideo = mode === "video";
  const providerOptions = isVideo ? [
    { id: MOTION_PROVIDER, model: MOTION_MODEL, label: "Motion card · free" },
    { id: MAGIC_HOUR_PROVIDER, model: MAGIC_HOUR_VIDEO_MODEL, label: "LTX 2.5 · Magic Hour trial" },
    { id: "demo", model: POLLINATIONS_VIDEO_MODEL, label: "Veo 3.1 Fast · paid provider" },
  ] : [
    { id: CLASSIC_IMAGE_PROVIDER, model: CLASSIC_IMAGE_MODEL, label: "Sana · free" },
    { id: "demo", model: POLLINATIONS_IMAGE_MODEL, label: "Seedream 4 · paid provider" },
    { id: "openai", model: OPENAI_IMAGE_MODEL, label: "OpenAI GPT Image Flare · paid provider" },
  ];
  const enabledOptions = availableProviders ? providerOptions.filter(({ id }) => availableProviders.includes(id)) : providerOptions;
  const requestedProvider = isVideo ? videoProvider : imageProvider;
  const selectedProvider = enabledOptions.find(({ id }) => id === requestedProvider) ?? enabledOptions[0];
  const motionSelected = selectedProvider?.id === MOTION_PROVIDER;
  const fixedDuration = motionSelected ? MOTION_DURATION : selectedProvider?.id === MAGIC_HOUR_PROVIDER ? MAGIC_HOUR_VIDEO_DURATION : null;
  const magicHourSelected = selectedProvider?.id === MAGIC_HOUR_PROVIDER;
  const classicSelected = selectedProvider?.id === CLASSIC_IMAGE_PROVIDER;
  const usesReference = motionSelected || selectedProvider?.id === "demo" || selectedProvider?.id === "openai";
  const usesCameraSettings = isVideo && selectedProvider?.id === "demo";
  const providerReady = availableProviders === null ? null : Boolean(selectedProvider);
  const creditCost = isVideo ? CREDIT_COSTS[duration >= 8 ? "video_hd" : "video_standard"] : CREDIT_COSTS.image_hd;

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const load = async () => {
      const [providerResponse, generationResponse] = await Promise.all([
        fetch("/api/providers", { signal: controller.signal }),
        fetch("/api/generations", { signal: controller.signal }).catch(() => null),
      ]);
      if (!providerResponse.ok) throw new Error("Model availability request failed.");
      const { providers } = await providerResponse.json() as {
        providers: { config: { id: string }; available: boolean }[];
      };
      if (!controller.signal.aborted) {
        setAvailableProviders(providers.filter(({ available }) => available).map(({ config }) => config.id));
      }
      if (!generationResponse?.ok) return;
      const { generations: previous } = await generationResponse.json() as { generations: GenerationItem[] };
      if (controller.signal.aborted) return;
      const inProgress = previous.filter((item) => item.providerGenerationId && (item.status === "processing" || item.status === "queued"));
      setGenerations((current) => [...current, ...inProgress.filter((item) => !current.some(({ id }) => id === item.id))]);
      setPollingIds((current) => new Set([...current, ...inProgress.map(({ id }) => id)]));
    };
    void load().catch(() => {
      if (!controller.signal.aborted) setError("Could not check available models. Reload the page and try again.");
    });
    return () => controller.abort();
  }, [userId]);

  useEffect(() => {
    const draft = readGenerationDraft();
    const reusedPrompt = searchParams.get("prompt");
    if (reusedPrompt !== null) setPrompt(reusedPrompt.slice(0, MAX_PROMPT_LENGTH));
    else if (draft) setPrompt(draft.prompt);
    setMode(requestedMode === "video" || (!requestedMode && draft?.mode === "video") ? "video" : "image");
  }, [requestedMode, searchParams]);

  useEffect(() => {
    if (pollingIds.size === 0) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const checks = await Promise.all(Array.from(pollingIds, async (id) => {
        const result = await fetch(`/api/generations/${id}`, { signal: controller.signal }).catch(() => null);
        if (!result?.ok) return null;
        const data = await result.json().catch(() => null);
        return data?.generation as GenerationItem | null;
      }));
      if (controller.signal.aborted) return;
      const updates = new Map<string, GenerationItem>();
      const completed = new Set<string>();
      for (const generation of checks) {
        if (!generation) continue;
        updates.set(generation.id, generation);
        if (generation.status !== "processing" && generation.status !== "queued") {
          completed.add(generation.id);
        }
      }
      setGenerations((current) => current.map((item) => updates.get(item.id) ?? item));
      if (completed.size > 0) {
        setPollingIds((current) => new Set([...current].filter((id) => !completed.has(id))));
      } else {
        timer = setTimeout(poll, 3000);
      }
    };
    timer = setTimeout(poll, 3000);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [pollingIds]);

  useEffect(() => {
    return () => {
      if (referenceUrl) URL.revokeObjectURL(referenceUrl);
    };
  }, [referenceUrl]);

  const handleReferenceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    e.target.value = "";
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Reference images must be 10 MB or smaller.");
      return;
    }
    setReferenceFile(file);
    setReferenceUrl(URL.createObjectURL(file));
    setError("");
  };

  const removeReference = () => {
    setReferenceFile(null);
    setReferenceUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating || isLoading || (userId && providerReady !== true)) return;
    if (!isAuthenticated()) {
      saveGenerationDraft(prompt.trim(), mode);
      sessionStorage.setItem(GENERATION_RETURN_KEY, "true");
      router.push("/login");
      return;
    }
    if (prompt.trim().length < 3) {
      setError("Enter at least three characters for your prompt.");
      return;
    }
    if (!selectedProvider) return;
    setError("");
    setGenerating(true);

    const formData = new FormData();
    formData.append("prompt", prompt.trim());
    formData.append("type", mode);
    formData.append("model", selectedProvider.model);
    formData.append("provider", selectedProvider.id);
    formData.append("aspectRatio", isVideo ? videoRatio : aspectRatio);
    if (negativePrompt) formData.append("negativePrompt", negativePrompt);
    if (mode === "video") {
      formData.append("duration", String(fixedDuration ?? duration));
      if (usesCameraSettings) {
        formData.append("cameraMovement", cameraMovement);
        formData.append("motionIntensity", motionIntensity);
      }
    }
    if (style) formData.append("style", style);
    if (selectedProvider.id === "openai") formData.append("quality", "hd");
    if (referenceFile && usesReference) formData.append("referenceImage", referenceFile);

    try {
      const res = await fetch("/api/generations", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      const gen = data.generation as GenerationItem;
      setGenerations((cur) => [gen, ...cur]);
      if (gen.status === "processing" || gen.status === "queued") {
        setPollingIds((prev) => new Set([...prev, gen.id]));
      }
      if (gen.status === "failed") {
        setError(gen.errorMessage ?? "Generation failed. You can retry with the same prompt.");
        return;
      }
      sessionStorage.removeItem(GENERATION_DRAFT_KEY);
      setPrompt("");
      document.getElementById("generation-results")?.scrollIntoView({ block: "nearest" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this creation?")) return;
    try {
      const res = await fetch(`/api/generations/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Could not delete creation.");
      setPollingIds((current) => new Set([...current].filter((item) => item !== id)));
      setGenerations((cur) => cur.filter((g) => g.id !== id));
    } catch {
      setError("Could not delete this creation. Try again.");
    }
  };

  const handleFavorite = async (id: string) => {
    try {
      const res = await fetch(`/api/generations/${id}/favorite`, { method: "POST", credentials: "include" });
      if (!res.ok) throw new Error("Could not update favorite.");
      const data = await res.json();
      setGenerations((cur) =>
        cur.map((g) => (g.id === id ? { ...g, isFavorite: data.isFavorite } : g))
      );
    } catch {
      setError("Could not update this favorite. Try again.");
    }
  };

  const handleDownload = (url: string | null) => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <main className="generator-workspace flex flex-col min-h-full">
      <div>
        {/* Settings panel (mobile: bottom sheet via stacked above results) */}
        <div className="px-6 py-8 lg:px-8 lg:py-10">
          <div className="max-w-5xl mx-auto">
            <div className="generator-heading flex flex-wrap items-end justify-between gap-5 mb-7">
              <div>
                <h1 className="text-foreground">
                  {isVideo ? "Create Video" : "Create Image"}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {isVideo ? "Create a short video from a prompt." : "Create an image from a prompt."}
                </p>
              </div>
              <div className="generator-modes flex gap-1" role="group" aria-label="Creation type">
                <Button
                  variant={mode === "image" ? "accent" : "ghost"}
                  aria-pressed={mode === "image"}
                  size="sm"
                  onClick={() => setMode("image")}
                >
                  <ImageIcon className="mr-2 h-4 w-4" /> Image
                </Button>
                <Button
                  variant={mode === "video" ? "accent" : "ghost"}
                  aria-pressed={mode === "video"}
                  size="sm"
                  onClick={() => setMode("video")}
                >
                  <Play className="mr-2 h-4 w-4" /> Video
                </Button>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
            <Card className="mb-8 workspace-enter generator-panel">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SettingsIcon className="h-4 w-4" /> Generation settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2 sm:col-span-2 lg:col-span-4">
                    <Label htmlFor="generation-prompt">Prompt</Label>
                    <Textarea
                      id="generation-prompt"
                      maxLength={MAX_PROMPT_LENGTH}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder={motionSelected ? "Write a short caption for your video…" : isVideo ? "A camera glides through a rain-soaked street…" : "A cinematic portrait of…"}
                      rows={3}
                      className="min-h-[120px] generator-prompt"
                    />
                  </div>
                  {selectedProvider && (
                    <div className="flex flex-col h-full">
                      <Label htmlFor="generation-model">Model</Label>
                      <Select id="generation-model" value={selectedProvider.id} disabled={generating}
                        onChange={(event) => isVideo ? setVideoProvider(event.target.value) : setImageProvider(event.target.value)}>
                        {enabledOptions.map(({ id, label }) => <Option key={id} value={id}>{label}</Option>)}
                      </Select>
                    </div>
                  )}
                  <div className="flex flex-col h-full">
                    <Label htmlFor="aspectRatio">Aspect ratio</Label>
                    <Select id="aspectRatio" value={isVideo ? videoRatio : aspectRatio} onChange={(e) => isVideo ? setVideoRatio(e.target.value) : setAspectRatio(e.target.value)}>
                      {ASPECT_RATIOS.filter((ratio) => !isVideo || ratio.value === "16:9" || ratio.value === "9:16").map((r) => (
                        <Option key={r.value} value={r.value}>
                          {r.label} ({r.value})
                        </Option>
                      ))}
                    </Select>
                  </div>
                  {isVideo ? (
                    <>
                      <div className="flex flex-col h-full">
                        <Label htmlFor="duration">Duration</Label>
                        <Select id="duration" value={String(fixedDuration ?? duration)} disabled={fixedDuration !== null} onChange={(e) => setDuration(Number(e.target.value))}>
                          {(fixedDuration !== null ? [fixedDuration] : POLLINATIONS_VIDEO_DURATIONS).map((seconds) => (
                            <Option key={seconds} value={String(seconds)}>{seconds} seconds</Option>
                          ))}
                        </Select>
                      </div>
                      {usesCameraSettings && <>
                      <div className="flex flex-col h-full">
                        <Label htmlFor="cameraMovement">Camera movement</Label>
                        <Select id="cameraMovement" value={cameraMovement} onChange={(e) => setCameraMovement(e.target.value)}>
                          {CAMERA_MOVEMENTS.map((c) => (
                            <Option key={c.value} value={c.value}>{c.label}</Option>
                          ))}
                        </Select>
                      </div>
                      <div className="flex flex-col h-full">
                        <Label htmlFor="motionIntensity">Motion intensity</Label>
                        <Select id="motionIntensity" value={motionIntensity} onChange={(e) => setMotionIntensity(e.target.value)}>
                          {MOTION_INTENSITY.map((m) => (
                            <Option key={m.value} value={m.value}>{m.label}</Option>
                          ))}
                        </Select>
                      </div>
                      </>}
                    </>
                  ) : (
                    <>
                      <div className="flex flex-col h-full">
                        <Label htmlFor="style">Style</Label>
                        <Select id="style" value={style} onChange={(e) => setStyle(e.target.value)}>
                          <Option value="">None</Option>
                          <Option value="cinematic">Cinematic</Option>
                          <Option value="anime">Anime</Option>
                          <Option value="product">Product photography</Option>
                          <Option value="3d">3D render</Option>
                        </Select>
                      </div>
                      <div className="flex flex-col h-full">
                        <Label htmlFor="negativePrompt">Negative prompt</Label>
                        <Textarea id="negativePrompt" value={negativePrompt} onChange={(e) => setNegativePrompt(e.target.value)} rows={2} placeholder="What to avoid…" />
                      </div>
                    </>
                  )}
                </div>

                <Separator className="my-4" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {usesReference && <div className="space-y-2">
                    <Label htmlFor="reference-upload">{motionSelected ? "Photo to animate (optional)" : isVideo ? "Starting frame (optional)" : "Reference image (optional)"}</Label>
                    <Button variant="outline" className="flex w-full justify-start gap-2" onClick={() => document.getElementById("reference-upload")?.click()}>
                      <FileImage className="h-5 w-5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{referenceFile ? referenceFile.name : "Upload reference"}</span>
                    </Button>
                    <input
                      id="reference-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleReferenceChange}
                      className="hidden"
                    />
                    {referenceUrl && (
                      <div className="mt-3 relative group">
                        <Image unoptimized width={96} height={96} src={referenceUrl} alt="Uploaded reference preview" className="h-24 w-24 rounded-lg border border-border object-cover" />
                        <button type="button" onClick={removeReference} className="absolute -top-2 -right-2 rounded-full bg-destructive text-background p-1">
                          <span className="sr-only">Remove</span>
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>}
                  <div className="flex flex-col justify-between gap-2">
                    <Button
                      type="submit"
                      variant="accent"
                      className="w-full h-12"
                      disabled={generating || isLoading || (Boolean(userId) && providerReady !== true)}
                    >
                      {generating ? (
                        <>
                          <RotateCcw className="mr-2 h-5 w-5 animate-spin" />
                          Generating…
                        </>
                      ) : isAuthenticated() ? "Generate" : "Sign in to generate"}
                    </Button>
                    {selectedProvider && <p className="text-center text-xs text-muted-foreground">
                      {classicSelected ? "Free · up to 768 px · one render per 45 seconds" :
                        motionSelected ? "Free · 4-second motion card or photo animation" :
                        magicHourSelected ? "480p · 5 seconds · 120 Magic Hour credits" : `${creditCost} Pixora credits per render`}
                    </p>}
                  </div>
                </div>

                {userId && providerReady === false && (
                  <p role="status" className="text-sm text-muted-foreground">{isVideo ? "Install FFmpeg with drawtext and libx264 to enable free motion cards." : "No image provider is currently enabled."}</p>
                )}
                {generating && <p role="status" className="text-sm text-muted-foreground">{isVideo ? (motionSelected ? "Rendering motion card…" : "Submitting video to the provider…") : "Rendering your image…"}</p>}
                {error && (
                  <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">{error}</div>
                )}
              </CardContent>
            </Card>

            </form>

            {/* Results gallery */}
            <Card id="generation-results" className="mt-8 scroll-mt-20 generator-panel">
              <CardHeader className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4" /> Results
                  <span className="ml-auto text-xs font-medium text-muted-foreground">
                    {generations.length} generation{generations.length === 1 ? "" : "s"}
                  </span>
                </CardTitle>
                <Button variant="outline" size="sm" onClick={() => { setGenerations([]); setPollingIds(new Set()); }} disabled={generations.length === 0}>
                  Clear
                </Button>
              </CardHeader>
              <CardContent>
                {generations.length === 0 ? (
                  <div className="text-center py-16">
                    <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
                    <h3 className="text-sm font-semibold text-foreground">No results yet</h3>
                    <p className="text-xs text-muted-foreground">Generate your first image or video.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {generations.map((g) => (
                      <Card key={g.id} className="group workspace-enter">
                        <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-surface">
                          {g.status === "succeeded" && g.resultUrl ? (
                            g.type === "video" && !/\.(png|jpe?g|webp)(?:[?#]|$)/i.test(g.resultUrl) ? (
                              <video
                                src={g.resultUrl}
                                controls
                                preload="metadata"
                                poster={g.thumbnailUrl !== g.resultUrl ? g.thumbnailUrl ?? undefined : undefined}
                                playsInline
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <Image
                                fill
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
                                unoptimized={g.resultUrl.startsWith("http")}
                                src={g.resultUrl}
                                alt={g.prompt}
                                loading="lazy"
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            )
                          ) : (
                            <div className="h-full w-full flex flex-col items-center justify-center bg-border text-muted-foreground">
                              {g.status === "failed" ? (
                                <>
                                  <RotateCcw className="h-6 w-6 mb-2 text-destructive" />
                                  <p className="text-xs text-destructive">Generation failed</p>
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="h-6 w-6 mb-2 animate-spin" />
                                  <p className="text-xs">Generating…</p>
                                </>
                              )}
                            </div>
                          )}
                          <Badge
                            variant={
                              g.status === "succeeded"
                                ? "success"
                                : g.status === "failed"
                                  ? "destructive"
                                  : "accent"
                            }
                            className="absolute top-2 left-2 z-20 text-[10px] px-2 py-0.5"
                          >
                            {g.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 px-3 pt-3">
                            {g.status === "succeeded" && (
                              <>
                                <button
                                  onClick={() => handleDownload(g.resultUrl)}
                                  className="p-2 bg-background/90 backdrop-blur rounded-lg text-foreground hover:bg-accent hover:text-background transition-colors"
                                  title="Download"
                                >
                                  <Download className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleFavorite(g.id)}
                                  className="p-2 bg-background/90 backdrop-blur rounded-lg text-foreground hover:bg-accent hover:text-background transition-colors"
                                  title={g.isFavorite ? "Unfavorite" : "Favorite"}
                                >
                                  <Heart className={`h-4 w-4 ${g.isFavorite ? "fill-accent" : ""}`} />
                                </button>
                              </>
                            )}
                          </div>
                        <CardContent className="pt-4">
                          <h3 className="text-sm font-semibold text-foreground truncate">{g.prompt}</h3>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                            <Badge variant="muted" className="text-[10px] px-2 py-1">{g.model}</Badge>
                            <Badge variant="muted" className="text-[10px] px-2 py-1">{g.aspectRatio}</Badge>
                            {g.duration && <Badge variant="muted" className="text-[10px] px-2 py-1">{g.duration}s</Badge>}
                            <Badge variant="muted" className="text-[10px] px-2 py-1">{g.creditsCost} cr</Badge>
                          </div>
                          {g.errorMessage && <p className="mb-3 text-xs text-muted-foreground">{g.errorMessage}</p>}
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/creations#creation-${g.id}`}
                              className="text-xs text-accent hover:text-accent-hover underline-offset-4"
                            >
                              View in My Creations
                            </Link>
                            <button
                              onClick={() => handleDelete(g.id)}
                              className="text-xs text-muted-foreground hover:text-destructive"
                            >
                              Delete
                            </button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function GeneratePage() {
  return (
    <Suspense fallback={<GenerateFallback />}>
      <GenerateClient />
    </Suspense>
  );
}

function GenerateFallback() {
  return (
    <div className="flex flex-col min-h-full">
      <div className="px-6 py-20 text-center">
        <div className="rounded-xl border border-border bg-surface p-8 inline-block">
          <p className="text-sm text-muted-foreground">Loading generation workspace…</p>
        </div>
      </div>
    </div>
  );
}
