"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Avatar({
  className,
  src,
  alt,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <img
      src={src}
      loading="lazy"
      alt={alt}
      className={cn(
        "rounded-full object-cover w-10 h-10 bg-border text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export function AvatarFallback({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full w-10 h-10 bg-surface text-muted-foreground text-sm font-medium",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "accent" | "destructive" | "success" | "muted" }) {
  const variants = {
    default: "border border-border bg-surface text-foreground px-2.5 py-0.5 rounded-md text-xs font-medium",
    accent: "bg-accent text-background px-2.5 py-0.5 rounded-md text-xs font-medium",
    destructive: "border border-destructive text-destructive px-2.5 py-0.5 rounded-md text-xs font-medium",
    success: "border border-success text-success px-2.5 py-0.5 rounded-md text-xs font-medium",
    muted: "bg-surface text-muted-foreground px-2.5 py-0.5 rounded-md text-xs font-medium",
  };
  return (
    <span className={cn(variants[variant], className)} {...props} />
  );
}
