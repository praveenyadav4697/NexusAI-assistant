"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Brain, BarChart3, Plus, Trash2, LogOut, Bot, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { chatApi } from "@/lib/api";
import { useAuthStore, useChatStore } from "@/store/chatStore";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const { activeSessionId, setActiveSession, addSession, newSession } = useChatStore();
  const { theme, setTheme } = useTheme();

  const { data: sessions, refetch } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => chatApi.listSessions().then((r) => r.data),
  });

  const handleNewChat = () => {
    newSession();
    router.push("/chat");
  };

  const handleDeleteSession = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    await chatApi.deleteSession(id);
    useChatStore.getState().removeSession(id);
    if (activeSessionId === id) {
      newSession();
      router.push("/chat");
    }
    refetch();
  };

  const navItems = [
    { href: "/chat", icon: MessageSquare, label: "Chat" },
    { href: "/memory", icon: Brain, label: "Memory" },
    { href: "/usage", icon: BarChart3, label: "Usage" },
  ];

  return (
    <aside className="w-64 flex flex-col border-r border-border bg-card h-full shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shrink-0">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-lg">NexusAI</span>
      </div>

      {/* New Chat */}
      <div className="p-3">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      {/* Nav */}
      <nav className="px-3 space-y-1">
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition",
              pathname.startsWith(href)
                ? "bg-accent text-foreground font-medium"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </nav>

      {/* Sessions */}
      <div className="flex-1 overflow-y-auto px-3 py-3 mt-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">
          Recent Chats
        </p>
        <div className="space-y-1">
          {(sessions ?? []).map((s) => (
            <Link
              key={s.id}
              href={`/chat/${s.id}`}
              className={cn(
                "group flex items-center gap-2 px-2 py-2 rounded-lg text-sm transition cursor-pointer",
                activeSessionId === s.id
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              )}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span className="flex-1 truncate">{s.title || "New chat"}</span>
              <button
                onClick={(e) => handleDeleteSession(e, s.id)}
                className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </Link>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-border space-y-2">
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary shrink-0">
            {user?.name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name || "User"}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.plan}</p>
          </div>
          <button
            onClick={() => { clearAuth(); router.push("/login"); }}
            className="text-muted-foreground hover:text-foreground transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
