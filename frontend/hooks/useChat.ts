"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { chatApi } from "@/lib/endpoints";
import { streamChatMessage } from "@/lib/stream";
import type { Message, SendMessageRequest, StreamToken } from "@/types";
import { useChatStore } from "@/store/chat";

const STREAM_FLUSH_MS = 50;

export function useSessions() {
  const setSessions = useChatStore((s) => s.setSessions);
  const sessions = useChatStore((s) => s.sessions);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await chatApi.listSessions();
      setSessions(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sessions");
    } finally {
      setLoading(false);
    }
  }, [setSessions]);

  useEffect(() => {
    if (sessions.length === 0) refresh();
  }, [refresh, sessions.length]);

  return { sessions, loading, error, refresh };
}

interface UseChatStreamArgs {
  sessionId: string;
  initialMessages?: Message[];
}

export function useChatStream({ sessionId, initialMessages = [] }: UseChatStreamArgs) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [streaming, setStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [sessionId, initialMessages]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }, []);

  useEffect(() => stop, [stop]);

  const send = useCallback(
    async (text: string, opts: Partial<SendMessageRequest> = {}) => {
      if (!text.trim()) return;
      setError(null);
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        created_at: new Date().toISOString(),
      };
      const assistantId = crypto.randomUUID();
      const assistantPlaceholder: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
        created_at: new Date().toISOString(),
      };
      setMessages((m) => [...m, userMsg, assistantPlaceholder]);
      setStreaming(true);
      setStreamingMessageId(assistantId);

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      let pendingContent = "";
      let flushTimer: ReturnType<typeof setTimeout> | null = null;
      const flushPendingContent = () => {
        if (flushTimer) {
          clearTimeout(flushTimer);
          flushTimer = null;
        }
        if (!pendingContent) return;
        const chunk = pendingContent;
        pendingContent = "";
        setMessages((prev) =>
          updateMessage(prev, assistantId, (message) => ({
            ...message,
            content: message.content + chunk,
          })),
        );
      };
      const scheduleFlush = () => {
        if (flushTimer) return;
        flushTimer = setTimeout(flushPendingContent, STREAM_FLUSH_MS);
      };

      try {
        for await (const evt of streamChatMessage(
          { session_id: sessionId, message: text, ...opts },
          ctrl.signal,
        )) {
          if (evt.type === "token" && typeof evt.content === "string") {
            pendingContent += evt.content;
            scheduleFlush();
          } else {
            flushPendingContent();
            handleEvent(evt, assistantId, setMessages);
          }
        }
      } catch (e) {
        if ((e as { name?: string })?.name !== "AbortError") {
          setError(e instanceof Error ? e.message : "Stream failed");
        }
      } finally {
        flushPendingContent();
        setStreaming(false);
        setStreamingMessageId(null);
        abortRef.current = null;
      }
    },
    [sessionId],
  );

  return { messages, setMessages, send, stop, streaming, streamingMessageId, error };
}

function handleEvent(
  evt: StreamToken,
  assistantId: string,
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>,
) {
  if (evt.type === "tool_result" && evt.sources) {
    setMessages((prev) =>
      updateMessage(prev, assistantId, (message) => ({
        ...message,
        sources: evt.sources as Message["sources"],
      })),
    );
  } else if (evt.type === "done") {
    setMessages((prev) =>
      updateMessage(prev, assistantId, (message) => {
        const updates: Partial<Message> = {};
        if (evt.sources) updates.sources = evt.sources as Message["sources"];
        if (evt.tool_calls) updates.tool_calls = evt.tool_calls as Message["tool_calls"];
        if (evt.latency_ms) updates.latency_ms = evt.latency_ms as number;
        return { ...message, ...updates };
      }),
    );
  } else if (evt.type === "error") {
    const errMsg = evt.message || evt.error || "The request could not be completed.";
    setMessages((prev) =>
      updateMessage(prev, assistantId, (message) => ({
        ...message,
        content: message.content ? `${message.content}\n\n${errMsg}` : errMsg,
      })),
    );
  }
}

function updateMessage(
  messages: Message[],
  id: string,
  updater: (message: Message) => Message,
) {
  const index = messages.findIndex((message) => message.id === id);
  if (index === -1) return messages;

  const current = messages[index];
  const updated = updater(current);
  if (updated === current) return messages;

  const next = messages.slice();
  next[index] = updated;
  return next;
}

export function useCreateSession() {
  const [loading, setLoading] = useState(false);
  const upsert = useChatStore((s) => s.upsertSession);

  return useCallback(
    async (title?: string) => {
      setLoading(true);
      try {
        const session = await chatApi.createSession(title);
        upsert(session);
        return session;
      } finally {
        setLoading(false);
      }
    },
    [upsert],
  );
}
