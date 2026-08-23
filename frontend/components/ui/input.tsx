"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", invalid, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "h-11 w-full rounded-lg px-3.5 text-sm",
        "bg-background/60 border border-border text-foreground",
        "placeholder:text-muted-foreground/70",
        "transition-colors duration-150",
        "focus:border-primary/70 focus:bg-background/80",
        "disabled:opacity-50 disabled:pointer-events-none",
        invalid && "border-destructive/60",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-lg px-3.5 py-2.5 text-sm resize-y",
        "bg-background/60 border border-border text-foreground",
        "placeholder:text-muted-foreground/70",
        "transition-colors duration-150",
        "focus:border-primary/70 focus:bg-background/80",
        invalid && "border-destructive/60",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, invalid, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "h-11 w-full rounded-lg px-3 text-sm appearance-none",
        "bg-background/60 border border-border text-foreground",
        "transition-colors duration-150",
        "focus:border-primary/70",
        invalid && "border-destructive/60",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = "Select";

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("text-sm font-medium text-foreground/90", className)}
      {...props}
    />
  );
}
