"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Trash2, MessageSquare, Search, Filter } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton, EmptyState, ErrorState } from "@/components/ui/feedback";
import { chatApi } from "@/lib/endpoints";
import { useChatStore } from "@/store/chat";
import { apiErrorMessage } from "@/lib/api";
import { useState, useMemo } from "react";

export default function ConversationsPage() {
  const qc = useQueryClient();
  const removeLocal = useChatStore((s) => s.removeSession);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["sessions"],
    queryFn: chatApi.listSessions,
  });

  const del = useMutation({
    mutationFn: (id: string) => chatApi.deleteSession(id),
    onSuccess: (_d, id) => {
      removeLocal(id);
      qc.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter(
      (s) =>
        s.title?.toLowerCase().includes(q) ||
        s.summary?.toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <>
      <TopBar title="Conversations" subtitle="All your chat sessions." />
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations…"
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-6">
                <ErrorState
                  message="Couldn't load conversations."
                  onRetry={() => qc.invalidateQueries({ queryKey: ["sessions"] })}
                />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="h-5 w-5" />}
                title={search ? "No matching conversations" : "No conversations yet"}
                description={
                  search
                    ? "Try a different search term."
                    : "Start a new chat to see it here."
                }
                action={
                  !search ? (
                    <Link href="/chat">
                      <Button variant="gradient" size="sm">
                        Start chatting
                      </Button>
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {filtered.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors group"
                  >
                    <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <Link
                      href={`/chat/${s.id}`}
                      className="flex-1 min-w-0"
                    >
                      <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                        {s.title || "Untitled conversation"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {s.message_count} messages ·{" "}
                        {formatDistanceToNow(new Date(s.updated_at), {
                          addSuffix: true,
                        })}
                      </p>
                    </Link>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("Delete this conversation?")) del.mutate(s.id);
                      }}
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {error && (
              <p className="text-xs text-destructive px-5 pb-4">{error}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
