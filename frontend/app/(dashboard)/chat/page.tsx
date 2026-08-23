"use client";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { chatApi } from "@/lib/endpoints";
import { useChatStore } from "@/store/chat";
import { Sparkles } from "lucide-react";
import type { Message } from "@/types";

export default function ChatHome() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<Message[]>([]);
  const upsert = useChatStore((s) => s.upsertSession);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await chatApi.createSession();
        if (cancelled) return;
        setSessionId(session.id);
        upsert(session);
      } catch (e) {
        console.error("Failed to create session", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [upsert]);

  if (!sessionId) {
    return (
      <>
        <TopBar title="New chat" />
        <div className="h-[calc(100vh-4rem)] grid place-items-center">
          <div className="h-6 w-6 rounded-full border-2 border-primary/40 border-t-primary animate-spin" />
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title="New chat" subtitle="Ask, search, or pull from your knowledge." />
      <ChatWindow sessionId={sessionId} initialMessages={initialMessages} />
    </>
  );
}