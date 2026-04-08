"use client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, Globe, Calculator, BookOpen, Cloud, Loader2 } from "lucide-react";

const TOOL_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  web_search: { label: "Searching the web", icon: <Globe className="w-3.5 h-3.5" /> },
  calculator: { label: "Calculating", icon: <Calculator className="w-3.5 h-3.5" /> },
  wikipedia_search: { label: "Checking Wikipedia", icon: <BookOpen className="w-3.5 h-3.5" /> },
  get_weather: { label: "Fetching weather", icon: <Cloud className="w-3.5 h-3.5" /> },
};

interface Props {
  content: string;
  activeTool: string | null;
  sources: Array<{ url: string; title?: string }>;
}

export function StreamingMessage({ content, activeTool, sources }: Props) {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
        <Bot className="w-4 h-4 text-primary" />
      </div>

      <div className="flex-1 max-w-[80%] space-y-2">
        {/* Tool indicator */}
        {activeTool && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs w-fit animate-pulse-soft">
            <Loader2 className="w-3 h-3 animate-spin" />
            {TOOL_LABELS[activeTool]?.icon}
            <span>{TOOL_LABELS[activeTool]?.label ?? activeTool}…</span>
          </div>
        )}

        {/* Streaming content */}
        {content && (
          <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed">
            <div className={`prose-chat ${!activeTool ? "cursor-blink" : ""}`}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </div>
          </div>
        )}

        {/* Sources forming */}
        {sources.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {sources.slice(0, 3).map((src, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted border border-border text-xs text-muted-foreground">
                <Globe className="w-3 h-3" />
                {src.title || (src.url ? new URL(src.url).hostname : "source")}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
