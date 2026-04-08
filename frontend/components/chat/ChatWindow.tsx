"use client";
import { useEffect, useRef } from "react";
import { Bot } from "lucide-react";
import { useChat } from "@/hooks/useChat";
import { MessageBubble } from "./MessageBubble";
import { StreamingMessage } from "./StreamingMessage";
import { InputBar } from "./InputBar";

interface Props {
  sessionId?: string;
}

export function ChatWindow({ sessionId }: Props) {
  const { messages, streaming, sendMessage, stopStreaming, loadSession } = useChat();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionId) loadSession(sessionId);
  }, [sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming.content]);

  const isEmpty = messages.length === 0 && !streaming.isStreaming;

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {isEmpty ? (
          <WelcomeScreen />
        ) : (
          <>
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {streaming.isStreaming && (
              <StreamingMessage
                content={streaming.content}
                activeTool={streaming.activeTool}
                sources={streaming.sources}
              />
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <InputBar
        onSend={sendMessage}
        isStreaming={streaming.isStreaming}
        onStop={stopStreaming}
      />
    </div>
  );
}

function WelcomeScreen() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center space-y-6 py-16">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
        <Bot className="w-8 h-8 text-primary" />
      </div>
      <div>
        <h2 className="text-2xl font-bold mb-2">How can I help you today?</h2>
        <p className="text-muted-foreground max-w-md">
          I can search the web for real-time information, run calculations,
          look up facts, and remember context from our conversations.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 max-w-lg w-full">
        {[
          { title: "🌐 Live web search", desc: "Get current news and data" },
          { title: "🧠 Persistent memory", desc: "I remember your preferences" },
          { title: "🔧 Built-in tools", desc: "Calculator, weather, Wikipedia" },
          { title: "✅ Verified answers", desc: "Grounded in real sources" },
        ].map((f) => (
          <div key={f.title} className="bg-card border border-border rounded-xl p-4 text-left">
            <p className="font-medium text-sm">{f.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
