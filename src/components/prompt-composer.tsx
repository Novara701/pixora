"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ImageIcon, Video } from "lucide-react";
import { MAX_PROMPT_LENGTH, saveGenerationDraft } from "@/lib/generation-draft";

export function PromptComposer() {
  const router = useRouter();
  const [mode, setMode] = useState<"image" | "video">("image");
  const [prompt, setPrompt] = useState("");

  return (
    <form className="prompt-composer" onSubmit={(event) => {
      event.preventDefault();
      saveGenerationDraft(prompt.trim(), mode);
      router.push(`/generate?mode=${mode}`);
    }}>
      <label className="sr-only" htmlFor="home-prompt">Describe your creation</label>
      <textarea id="home-prompt" rows={2} maxLength={MAX_PROMPT_LENGTH} value={prompt}
        onChange={(event) => setPrompt(event.target.value)} placeholder={mode === "image" ? "Describe the image you want to make…" : "Write a caption for your motion card…"} />
      <div className="composer-controls">
        <div role="group" aria-label="Creation type" className="composer-modes">
          <button type="button" aria-pressed={mode === "image"} onClick={() => setMode("image")}><ImageIcon size={15} /> Image</button>
          <button type="button" aria-pressed={mode === "video"} onClick={() => setMode("video")}><Video size={15} /> Video</button>
        </div>
        <button className="composer-submit" type="submit">Open studio <ArrowUpRight size={17} /></button>
      </div>
    </form>
  );
}
