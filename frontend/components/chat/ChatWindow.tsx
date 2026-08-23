"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import { MessageBubble } from "./MessageBubble";
import { InputBar } from "./InputBar";
import type { Message } from "@/types";
import { useChatStream } from "@/hooks/useChat";
import { Sparkles, ArrowDown, MessageSquare, FileText, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatWindowProps {
  sessionId: string;
  initialMessages?: Message[];
  welcomeMessage?: string;
}

const EMPTY_MESSAGES: Message[] = [];
const BOTTOM_THRESHOLD = 120;

export function ChatWindow({ sessionId, initialMessages = [], welcomeMessage }: ChatWindowProps) {
  const stableInitialMessages = initialMessages.length ? initialMessages : EMPTY_MESSAGES;
  const { messages, send, streaming, streamingMessageId, stop } = useChatStream({
    sessionId,
    initialMessages: stableInitialMessages,
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const scrollFrameRef = useRef<number | null>(null);
  const [showJump, setShowJump] = useState(false);

  const lastMessage = messages[messages.length - 1];

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = useCallback((e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distFromBottom < BOTTOM_THRESHOLD;
    setShowJump((visible) => {
      const nextVisible = distFromBottom > 240;
      return visible === nextVisible ? visible : nextVisible;
    });
  }, []);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    if (scrollFrameRef.current) cancelAnimationFrame(scrollFrameRef.current);
    scrollFrameRef.current = requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      scrollToBottom();
    });
  }, [lastMessage?.content, messages.length, scrollToBottom]);

  useEffect(
    () => () => {
      if (scrollFrameRef.current) cancelAnimationFrame(scrollFrameRef.current);
    },
    [],
  );

  const messageList = useMemo(
    () =>
      messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          isStreaming={streaming && message.id === streamingMessageId}
        />
      )),
    [messages, streaming, streamingMessageId],
  );

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto"
        >
          {messages.length === 0 ? (
            <ChatEmptyState hint={welcomeMessage} />
          ) : (
            <div className="max-w-3xl mx-auto py-4">
              {messageList}
            </div>
          )}
        </div>

        {showJump && (
          <div className="absolute bottom-4 right-6 z-10">
            <Button
              size="icon"
              variant="secondary"
              onClick={() => scrollToBottom("smooth")}
              aria-label="Scroll to bottom"
              className="shadow-lg"
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <InputBar onSend={send} streaming={streaming} onStop={stop} />
    </div>
  );
}

function ChatEmptyState({ hint }: { hint?: string }) {
  const suggestions = [
    {
      icon: MessageSquare,
      text: "Summarize my last conversation",
    },
    {
      icon: FileText,
      text: "Explain a concept from my documents",
    },
    {
      icon: Brain,
      text: "Plan my week with reminders in memory",
    },
    {
      icon: Sparkles,
      text: "Search the web for recent AI news",
    },
  ];

  return (
    <div className="h-full flex items-center justify-center px-6">
      <div className="max-w-xl text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-indigo-500 grid place-items-center shadow-[0_8px_24px_-8px_rgba(108,60,255,0.5)]">
          <Sparkles className="h-6 w-6 text-white" strokeWidth={2.4} />
        </div>
        <h2 className="mt-6 text-xl font-semibold tracking-tight">
          {hint ?? "How can I help you today?"}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
          Ask anything, search the web, or pull from your knowledge base.
        </p>
        <div className="mt-6 grid sm:grid-cols-2 gap-2.5">
          {suggestions.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.text}
                className="flex items-center gap-2.5 text-left text-sm px-3.5 py-3 rounded-xl bg-card border border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground transition-colors cursor-default"
              >
                <Icon className="h-4 w-4 text-primary/70 shrink-0" />
                {s.text}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
