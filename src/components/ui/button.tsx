"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-lg border border-border text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-background text-foreground shadow-sm hover:bg-surface-hover",
        accent: "bg-action text-foreground hover:bg-action-hover border-accent/25",
        outline: "bg-surface border-border hover:bg-surface-hover",
        ghost: "bg-transparent hover:bg-surface-hover",
        destructive: "bg-destructive text-background hover:bg-destructive-hover",
        link: "bg-transparent text-accent underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-6 py-3",
        sm: "h-9 px-4 py-2",
        lg: "h-12 px-8 py-3",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  isLoading,
  asChild,
  children,
  ...props
}: ButtonProps) {
  const base = buttonVariants({ variant, size, className });

  if (asChild) {
    const child = React.Children.only(children) as React.ReactElement<any>;
    const mergedOnClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      props.onClick?.(e);
      child.props.onClick?.(e);
    };
    return React.cloneElement(child, {
      ...props,
      onClick: mergedOnClick,
      className: cn(base, child.props.className, className),
      "data-loading": isLoading || undefined,
    });
  }

  return (
    <button
      type="button"
      className={cn(base, isLoading && "cursor-wait")}
      {...props}
      disabled={isLoading || props.disabled}
      aria-busy={isLoading || undefined}
    >
      {isLoading ? (
        <>
          <svg className="mr-2 h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Loading...
        </>
      ) : (
        children
      )}
    </button>
  );
}
