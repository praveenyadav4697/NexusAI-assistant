"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  MessageSquare,
  LayoutDashboard,
  Library,
  FileText,
  Brain,
  KeyRound,
  Plug,
  BarChart3,
  Activity,
  Settings,
  User as UserIcon,
  Plus,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Brand } from "./Brand";
import { useChatStore } from "@/store/chat";
import { Button } from "@/components/ui/button";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/knowledge", label: "Knowledge Base", icon: Library },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/api-keys", label: "API Keys", icon: KeyRound },
  { href: "/integrations", label: "Integrations", icon: Plug },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/usage", label: "Usage", icon: Activity },
];

const bottomNav = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile", label: "Profile", icon: UserIcon },
];

/* ── Desktop Sidebar ── */
export function Sidebar() {
  const pathname = usePathname();
  const sessions = useChatStore((s) => s.sessions);
  const activeSessionId = useChatStore((s) => s.activeSessionId);
  const setActive = useChatStore((s) => s.setActiveSession);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile sidebar open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const sidebarContent = (
    <>
      <div className="h-16 px-5 flex items-center border-b border-border/60">
        <Brand />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        <div className="px-2 mb-3">
          <Link
            href="/chat"
            onClick={() => setActive(null)}
            className="inline-flex items-center gap-2 w-full h-9 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors shadow-[0_4px_12px_-4px_rgba(108,60,255,0.45)]"
          >
            <Plus className="h-4 w-4" />
            New chat
          </Link>
        </div>

        {nav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 h-9 px-3 rounded-lg text-sm font-medium transition-all duration-150",
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                )}
              />
              {item.label}
              {active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}

        {sessions.length > 0 && (
          <div className="pt-4 mt-4 border-t border-border/60">
            <p className="px-3 mb-2 text-[10px] uppercase tracking-widest text-muted-foreground/60 font-semibold">
              Recent
            </p>
            <div className="space-y-0.5">
              {sessions.slice(0, 8).map((s) => {
                const active = activeSessionId === s.id;
                return (
                  <Link
                    key={s.id}
                    href={`/chat/${s.id}`}
                    onClick={() => setActive(s.id)}
                    className={cn(
                      "block truncate px-3 py-1.5 text-xs rounded-md transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                    )}
                    title={s.title ?? "Untitled"}
                  >
                    {s.title || "Untitled conversation"}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-border/60 px-3 py-3 space-y-0.5">
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 h-9 px-3 rounded-lg text-sm font-medium transition-all duration-150",
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4",
                  active ? "text-primary" : "",
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 h-10 w-10 rounded-lg bg-card border border-border grid place-items-center hover:bg-muted transition-colors"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle navigation"
      >
        {mobileOpen ? (
          <X className="h-4 w-4 text-foreground" />
        ) : (
          <Menu className="h-4 w-4 text-foreground" />
        )}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 h-screen sticky top-0 border-r border-border/60 bg-card/50 backdrop-blur-sm">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar */}
      <aside
        className={cn(
          "md:hidden fixed inset-y-0 left-0 z-40 w-64 flex flex-col border-r border-border/60 bg-card/95 backdrop-blur-md transition-transform duration-250 ease-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Spacer for hamburger button area */}
        <div className="h-16" />
        {sidebarContent}
      </aside>
    </>
  );
}
