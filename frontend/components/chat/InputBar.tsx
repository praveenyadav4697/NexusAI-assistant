"use client";
import { useState, useRef, useCallback } from "react";
import { Send, Square, Globe, Brain, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onSend: (message: string, opts: { enableWebSearch: boolean; enableMemory: boolean }) => void;
  isStreaming: boolean;
  onStop: () => void;
  disabled?: boolean;
}

export function InputBar({ onSend, isStreaming, onStop, disabled }: Props) {
  const [value, setValue] = useState("");
  const [webSearch, setWebSearch] = useState(true);
  const [memory, setMemory] = useState(true);
  const [showOptions, setShowOptions] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed, { enableWebSearch: webSearch, enableMemory: memory });
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [value, isStreaming, onSend, webSearch, memory]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
    }
  };

  const SUGGESTIONS = [
    "What's the latest news today?",
    "What's the weather like in Tokyo?",
    "Explain quantum computing simply",
    "Calculate compound interest: $10,000 at 7% for 10 years",
  ];

  return (
    <div className="border-t border-border bg-background/80 backdrop-blur-sm p-4">
      {/* Suggestions (when empty) */}
      {!value && !isStreaming && (
        <div className="flex flex-wrap gap-2 mb-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setValue(s)}
              className="text-xs px-3 py-1.5 rounded-full border border-border bg-muted text-muted-foreground hover:text-foreground hover:border-primary/40 transition"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl overflow-hidden focus-within:border-primary/50 transition">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything… (Shift+Enter for new line)"
          disabled={disabled}
          rows={1}
          className="w-full px-4 pt-3.5 pb-2 bg-transparent text-sm resize-none focus:outline-none placeholder:text-muted-foreground min-h-[52px]"
        />

        <div className="flex items-center justify-between px-3 pb-3">
          {/* Options */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setWebSearch((v) => !v)}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition",
                webSearch
                  ? "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                  : "bg-muted text-muted-foreground border border-transparent"
              )}
            >
              <Globe className="w-3 h-3" />
              Web
            </button>
            <button
              onClick={() => setMemory((v) => !v)}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition",
                memory
                  ? "bg-purple-500/15 text-purple-400 border border-purple-500/30"
                  : "bg-muted text-muted-foreground border border-transparent"
              )}
            >
              <Brain className="w-3 h-3" />
              Memory
            </button>
          </div>

          {/* Send / Stop */}
          {isStreaming ? (
            <button
              onClick={onStop}
              className="w-8 h-8 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400 hover:bg-red-500/30 transition"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!value.trim() || disabled}
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition",
                value.trim()
                  ? "bg-primary text-white hover:bg-primary/90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground mt-2">
        NexusAI can make mistakes. Verify important information.
      </p>
    </div>
  );
}
