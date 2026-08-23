"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { chatApi } from "@/lib/endpoints";
import { useChatStore } from "@/store/chat";
import { ErrorState } from "@/components/ui/feedback";
import type { Message } from "@/types";

export default function ChatSessionPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const [messages, setMessages] = useState<Message[]>([]);
  const [title, setTitle] = useState<string>("Conversation");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const upsert = useChatStore((s) => s.upsertSession);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const detail = await chatApi.getSession(sessionId);
        if (cancelled) return;
        setMessages(detail.messages);
        setTitle(detail.title ?? "Conversation");
        upsert({
          id: detail.id,
          title: detail.title,
          summary: detail.summary,
          is_archived: detail.is_archived,
          message_count: detail.message_count,
          created_at: detail.created_at,
          updated_at: detail.updated_at,
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load conversation");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId, upsert]);

  if (loading) {
    return (
      <>
        <TopBar title="Conversation" />
        <div className="h-[calc(100vh-4rem)] grid place-items-center">
          <div className="h-6 w-6 rounded-full border-2 border-primary/40 border-t-primary animate-spin" />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <TopBar title="Conversation" />
        <div className="p-6 max-w-3xl mx-auto">
          <ErrorState message={error} onRetry={() => location.reload()} />
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title={title} />
      <ChatWindow sessionId={sessionId} initialMessages={messages} />
    </>
  );
}