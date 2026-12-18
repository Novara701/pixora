"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Input(
  props: React.InputHTMLAttributes<HTMLInputElement>
) {
  const { className, type, ...rest } = props;
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-lg border border-border bg-surface px-4 py-2 text-sm text-foreground placeholder-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...rest}
    />
  );
}

export function Label(
  props: React.LabelHTMLAttributes<HTMLLabelElement>
) {
  const { className, ...rest } = props;
  return (
    <label className={cn("text-sm font-medium text-foreground mb-1.5 block", className)} {...rest} />
  );
}

export function Textarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>
) {
  const { className, ...rest } = props;
  return (
    <textarea
      className={cn(
        "flex w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...rest}
    />
  );
}

export function Select(
  props: React.SelectHTMLAttributes<HTMLSelectElement>
) {
  const { className, children, ...rest } = props;
  return (
    <select
      className={cn(
        "flex h-11 w-full rounded-lg border border-border bg-surface px-4 py-2 text-sm text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Option(props: React.OptionHTMLAttributes<HTMLOptionElement>) {
  return <option {...props} />;
}
