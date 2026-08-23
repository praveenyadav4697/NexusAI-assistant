"use client";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Send, Square, Globe, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface InputBarProps {
  onSend: (text: string, opts: { enable_web_search: boolean; enable_memory: boolean }) => void;
  streaming: boolean;
  onStop?: () => void;
  disabled?: boolean;
}

export function InputBar({ onSend, streaming, onStop, disabled }: InputBarProps) {
  const [text, setText] = useState("");
  const [web, setWeb] = useState(true);
  const [mem, setMem] = useState(true);
  const ref = useRef<HTMLTextAreaElement>(null);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    onSend(trimmed, { enable_web_search: web, enable_memory: mem });
    setText("");
    requestAnimationFrame(() => {
      if (ref.current) ref.current.style.height = "auto";
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function autoGrow() {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }

  return (
    <form
      onSubmit={submit}
      className="border-t border-border/60 bg-background/80 backdrop-blur-xl"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4">
        <div
          className={cn(
            "rounded-2xl bg-card/80 border border-border/60 p-3 transition-all duration-200",
            "focus-within:border-primary/50 focus-within:shadow-[0_0_0_1px_rgba(108,60,255,0.15)]",
            "backdrop-blur-sm",
          )}
        >
          <textarea
            ref={ref}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              autoGrow();
            }}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Message NexusAI…"
            disabled={disabled}
            className="w-full resize-none bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/50 px-2 py-1.5"
          />
          <div className="flex items-center justify-between gap-2 mt-2">
            <div className="flex items-center gap-1.5">
              <Chip
                active={web}
                onClick={() => setWeb((v) => !v)}
                icon={<Globe className="h-3.5 w-3.5" />}
                label="Web"
              />
              <Chip
                active={mem}
                onClick={() => setMem((v) => !v)}
                icon={<Brain className="h-3.5 w-3.5" />}
                label="Memory"
              />
            </div>
            {streaming ? (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                onClick={onStop}
                aria-label="Stop"
              >
                <Square className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                variant="gradient"
                disabled={!text.trim() || disabled}
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground/60 text-center mt-2.5">
          NexusAI can make mistakes. Verify important information.
        </p>
      </div>
    </form>
  );
}

function Chip({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-xs font-medium border transition-all duration-150",
        active
          ? "bg-primary/15 text-primary border-primary/30"
          : "bg-muted/60 text-muted-foreground border-border/60 hover:text-foreground hover:bg-muted",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
