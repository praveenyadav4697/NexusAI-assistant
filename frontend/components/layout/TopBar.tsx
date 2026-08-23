"use client";
import { Bell, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function TopBar({ title, subtitle }: { title?: string; subtitle?: string }) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="h-full pl-16 md:pl-6 pr-6 flex items-center justify-between gap-4">
        <div className="min-w-0">
          {title && (
            <h1 className="text-lg font-semibold tracking-tight truncate">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* User pill */}
          <div className="hidden sm:flex items-center gap-2.5 px-3 h-9 rounded-lg bg-muted/60 border border-border/60">
            <span className="grid place-items-center h-6 w-6 rounded-full bg-gradient-to-br from-primary to-indigo-500 text-[10px] font-semibold text-white shadow-[0_2px_8px_-2px_rgba(108,60,255,0.5)]">
              <UserIcon className="h-3 w-3" />
            </span>
            <span className="text-sm font-medium max-w-32 truncate text-foreground/90">
              Local Workspace
            </span>
          </div>

          <Button
            size="icon"
            variant="ghost"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Profile"
            title="Profile"
          >
            <UserIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
