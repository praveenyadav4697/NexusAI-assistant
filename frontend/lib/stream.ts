"use client";
import { API_BASE } from "./api";
import type { SendMessageRequest, StreamToken } from "@/types";

/**
 * SSE-style streaming via fetch + incremental line parsing.
 * Handles newline-delimited JSON and `data:` framed payloads.
 */
export async function* streamChatMessage(
  body: SendMessageRequest,
  signal?: AbortSignal,
): AsyncGenerator<StreamToken> {
  const res = await fetch(`${API_BASE}/chat/message`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    yield { type: "error", error: text || `Stream failed (${res.status})` };
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const parsed = parseStreamLine(rawLine);
        if (!parsed) continue;
        yield parsed;
        if (parsed.type === "done") return;
      }
    }

    const parsedTail = parseStreamLine(buffer);
    if (parsedTail) yield parsedTail;
  } finally {
    reader.releaseLock();
  }

  yield { type: "done" };
}

function parseStreamLine(rawLine: string): StreamToken | null {
  const line = rawLine.trim();
  if (!line || line === "[DONE]") return null;

  const payload = line.startsWith("data:") ? line.slice(5).trim() : line;
  if (!payload || payload === "[DONE]") return null;

  try {
    return JSON.parse(payload) as StreamToken;
  } catch {
    return { type: "token", content: payload };
  }
}
