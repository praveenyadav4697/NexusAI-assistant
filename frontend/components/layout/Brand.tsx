"use client";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({
  className,
  showName = true,
}: {
  className?: string;
  showName?: boolean;
}) {
  return (
    <Link
      href="/chat"
      className={cn(
        "inline-flex items-center gap-2.5 text-foreground/90 hover:text-foreground transition-colors",
        className,
      )}
    >
      <span className="relative grid place-items-center h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-indigo-500 shadow-[0_6px_18px_-6px_rgba(124,77,255,0.55)]">
        <Sparkles className="h-4 w-4 text-white" strokeWidth={2.4} />
      </span>
      {showName && (
        <span className="font-semibold tracking-tight">NexusAI</span>
      )}
    </Link>
  );
}