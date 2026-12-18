"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { Image as ImageIcon, Play, Download, Heart, Trash2 } from "lucide-react";
import NextImage from "next/image";
import { saveGenerationDraft } from "@/lib/generation-draft";

interface CreationCardProps {
  generation: {
    id: string;
    status: string;
    type: string;
    model: string;
    aspectRatio: string | null;
    duration: number | null;
    creditsCost: number;
    prompt: string;
    resultUrl: string | null;
    thumbnailUrl?: string | null;
    isFavorite: boolean;
  };
}

export function CreationCard({ generation }: CreationCardProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const stillFrame = generation.resultUrl && /\.(png|jpe?g|webp)(?:[?#]|$)/i.test(generation.resultUrl);
  const poster = generation.thumbnailUrl === generation.resultUrl ? undefined : generation.thumbnailUrl;

  const handleDownload = () => {
    if (!generation.resultUrl) return;
    const a = document.createElement("a");
    a.href = generation.resultUrl;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReuse = () => {
    const mode = generation.type === "video" ? "video" : "image";
    saveGenerationDraft(generation.prompt, mode);
    router.push(`/generate?mode=${mode}`);
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this creation?")) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/generations/${generation.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Request failed.");
      router.refresh();
    } catch {
      alert("Failed to delete.");
    } finally {
      setDeleting(false);
    }
  };

  const handleFavorite = async () => {
    try {
      const response = await fetch(`/api/generations/${generation.id}/favorite`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Request failed.");
      router.refresh();
    } catch {
      alert("Failed to update favorite.");
    }
  };

  return (
    <article id={`creation-${generation.id}`} className="scroll-mt-20 rounded-xl border border-border bg-surface overflow-hidden">
      <div className="relative aspect-video overflow-hidden border-b border-border bg-surface group">
        {generation.resultUrl ? (
          generation.type === "video" && !stillFrame ? (
            <video
              src={generation.resultUrl}
              controls
              preload="none"
              poster={poster ?? undefined}
              playsInline
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <NextImage
              src={generation.resultUrl}
              alt={generation.prompt}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 25vw"
              unoptimized={generation.resultUrl.startsWith("http")}
            />
          )
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-border text-muted-foreground text-sm">
            {generation.type === "video" ? <><Play className="mr-2 h-4 w-4" /> Video</> : <><ImageIcon className="mr-2 h-4 w-4" /> Image</>}
          </div>
        )}
        <Badge variant="muted" className="absolute top-2 left-2 z-20 text-[10px] px-2 py-0.5">
          {generation.type}
        </Badge>
        <Badge
          variant={
            generation.status === "succeeded"
              ? "success"
              : generation.status === "failed"
                ? "destructive"
                : "accent"
          }
          className="absolute top-2 left-10 z-20 text-[10px] px-2 py-0.5"
        >
          {generation.status}
        </Badge>
        {generation.status === "succeeded" && generation.resultUrl && (
          <button
            onClick={handleDownload}
            className="absolute top-2 right-2 z-20 p-2 bg-background/90 backdrop-blur rounded-lg text-foreground hover:bg-accent hover:text-background transition-colors"
            title="Download"
          >
            <Download className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-sm font-semibold text-foreground truncate">{generation.prompt}</h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <Badge variant="muted" className="text-[10px] px-2 py-1">{generation.model}</Badge>
          <Badge variant="muted" className="text-[10px] px-2 py-1">{generation.aspectRatio}</Badge>
          {generation.duration && <Badge variant="muted" className="text-[10px] px-2 py-1">{generation.duration}s</Badge>}
          <Badge variant="muted" className="text-[10px] px-2 py-1">{generation.creditsCost} cr</Badge>
          <Badge variant={generation.isFavorite ? "accent" : "muted"} className="text-[10px] px-2 py-1">
            {generation.isFavorite ? "Favorited" : "Favorite"}
          </Badge>
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" size="sm" onClick={handleReuse} disabled={deleting}>
            Reuse prompt
          </Button>
          <button
            onClick={handleFavorite}
            className="flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-hover transition-colors"
          >
            <Heart className={`h-3.5 w-3.5 ${generation.isFavorite ? "fill-accent" : ""}`} />
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-hover transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" /> {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </article>
  );
}
