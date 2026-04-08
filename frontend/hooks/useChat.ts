"use client";
import { useCallback, useRef } from "react";
import { useChatStore } from "@/store/chatStore";
import { chatApi } from "@/lib/api";
import type { SSEEvent } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function useChat() {
  const {
    messages, streaming, activeSessionId,
    appendMessage, startStreaming, appendToken,
    setActiveTool, setSources, finishStreaming,
    setActiveSession, addSession,
  } = useChatStore();

  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string, options = { enableWebSearch: true, enableMemory: true }) => {
      if (streaming.isStreaming) return;

      // Append user message immediately
      appendMessage({
        id: crypto.randomUUID(),
        role: "user",
        content,
        created_at: new Date().toISOString(),
      });

      startStreaming();
      abortRef.current = new AbortController();

      const token = localStorage.getItem("access_token");
      let fullResponse = "";

      try {
        const response = await fetch(`${API_URL}/api/v1/chat/message`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            session_id: activeSessionId,
            message: content,
            enable_web_search: options.enableWebSearch,
            enable_memory: options.enableMemory,
          }),
          signal: abortRef.current.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error("Stream request failed");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const raw = line.slice(6).trim();
            if (!raw || raw === "[DONE]") continue;

            try {
              const event: SSEEvent = JSON.parse(raw);
              switch (event.type) {
                case "session":
                  setActiveSession(event.session_id);
                  break;
                case "tool_call":
                  setActiveTool(event.tool);
                  break;
                case "tool_result":
                  setActiveTool(null);
                  if (event.sources?.length) setSources(event.sources);
                  break;
                case "token":
                  fullResponse += event.content;
                  appendToken(event.content);
                  break;
                case "done":
                  fullResponse = event.full_response || fullResponse;
                  if (event.sources?.length) setSources(event.sources);
                  break;
                case "error":
                  console.error("Agent error:", event.message);
                  break;
              }
            } catch { /* skip malformed */ }
          }
        }
      } catch (err: unknown) {
        if ((err as Error).name !== "AbortError") {
          console.error("Stream error:", err);
        }
      } finally {
        finishStreaming(fullResponse || "Sorry, something went wrong.");
      }
    },
    [streaming.isStreaming, activeSessionId, appendMessage, startStreaming,
      appendToken, setActiveTool, setSources, finishStreaming, setActiveSession]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const loadSession = useCallback(async (sessionId: string) => {
    const res = await chatApi.getSession(sessionId);
    setActiveSession(sessionId);
    useChatStore.getState().setMessages(res.data.messages ?? []);
  }, [setActiveSession]);

  const newSession = useCallback(() => {
    setActiveSession(null);
    useChatStore.getState().setMessages([]);
  }, [setActiveSession]);

  return { messages, streaming, sendMessage, stopStreaming, loadSession, newSession };
}
