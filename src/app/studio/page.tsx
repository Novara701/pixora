"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/avatar-badge";
import { Image as ImageIcon, Play, RefreshCw, ImageMinus, Maximize, Crop, Link as LinkIcon, Sparkles, Edit } from "lucide-react";
import { useAuth } from "@/auth-provider";

const tools = [
  {
    title: "AI Image Variations",
    desc: "Generate variations of an existing image while preserving composition.",
    icon: RefreshCw,
    cat: "Image",
    href: "/generate?mode=image",
  },
  {
    title: "Background Replacement",
    desc: "Replace the background of an image with a new AI-generated scene.",
    icon: ImageMinus,
    cat: "Image",
    href: "#",
    comingSoon: true,
  },
  {
    title: "Image Enhancement",
    desc: "Improve lighting, color, and detail of any generated image.",
    icon: Maximize,
    cat: "Image",
    href: "#",
    comingSoon: true,
  },
  {
    title: "Image Upscaling",
    desc: "Increase resolution and sharpen details of your creations.",
    icon: Crop,
    cat: "Image",
    href: "#",
    comingSoon: true,
  },
  {
    title: "Object Removal",
    desc: "Remove unwanted objects from an image with AI inpainting.",
    icon: Edit,
    cat: "Image",
    href: "#",
    comingSoon: true,
  },
  {
    title: "Image-to-Video",
    desc: "Turn any generated image into a cinematic video clip.",
    icon: Play,
    cat: "Video",
    href: "/generate?mode=video",
  },
  {
    title: "Prompt Improvement",
    desc: "Let AI expand and refine your prompts for better generations.",
    icon: Sparkles,
    cat: "Utility",
    href: "#",
    comingSoon: true,
  },
  {
    title: "Image Editor",
    desc: "Manual edits, cropping, and annotations on your creations.",
    icon: ImageIcon,
    cat: "Image",
    href: "#",
    comingSoon: true,
  },
];

export default function StudioPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="flex flex-col min-h-full">
      <div>
        <main className="px-6 py-8 lg:px-8 lg:py-10">
          <div className="mb-10">
            <h1 className="text-2xl font-display font-bold text-foreground">Creative Studio</h1>
            <p className="text-sm text-muted-foreground">
              Edit, enhance, and reimagine your creations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {tools.map((tool) => (
              <Card key={tool.title} className="group hover:border-accent transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-accent/10 p-3 text-accent">
                      <tool.icon className="h-5 w-5" />
                    </div>
                    <Badge variant="muted" className="ml-auto text-[10px] px-2 py-0.5">
                      {tool.cat}
                    </Badge>
                  </div>
                  <CardTitle className="text-base">{tool.title}</CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground mb-4">{tool.desc}</p>
                  {tool.comingSoon ? (
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <span className="rounded bg-surface-hover px-2 py-0.5">Coming soon</span>
                    </div>
                  ) : (
                    <Button variant="outline" asChild size="sm" disabled={!isAuthenticated()}>
                      <Link href={tool.href}>
                        Open <span className="ml-1 h-3 w-3"><span className="relative -top-px">›</span></span>
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {!isAuthenticated() && (
            <div className="mt-10 rounded-xl border border-border bg-surface p-8 text-center">
              <h3 className="text-sm font-semibold text-foreground mb-2">Log in to use the studio</h3>
              <p className="text-xs text-muted-foreground mb-4">Studio tools are available to signed-in users.</p>
              <Button variant="accent" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
