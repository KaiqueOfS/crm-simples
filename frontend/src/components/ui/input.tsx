import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<
  HTMLInputElement,
  InputProps
>(
  (
    {
      className,
      type = "text",
      ...props
    },
    ref
  ) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "flex min-h-12 w-full rounded-[14px]",
          "border border-field-border",
          "bg-input text-foreground",
          "px-3.5 py-2",
          "text-base",
          "placeholder:text-muted-foreground",
          "orbis-transition",
          "outline-none",
          "hover:border-foreground/60",
          "focus:border-ring",
          "focus:ring-4",
          "focus:ring-ring/15",
          "aria-[invalid=true]:border-destructive",
          "aria-[invalid=true]:focus:ring-destructive/15",
          "disabled:cursor-not-allowed",
          "disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";