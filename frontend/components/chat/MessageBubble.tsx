"use client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, User, Globe, Calculator, BookOpen, Cloud } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Message } from "@/types";
import { formatDistanceToNow } from "date-fns";

const TOOL_ICONS: Record<string, React.ReactNode> = {
  web_search: <Globe className="w-3 h-3" />,
  calculator: <Calculator className="w-3 h-3" />,
  wikipedia_search: <BookOpen className="w-3 h-3" />,
  get_weather: <Cloud className="w-3 h-3" />,
};

interface Props {
  message: Message;
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex gap-3 group animate-fade-in", isUser && "flex-row-reverse")}>
      {/* Avatar */}
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1",
        isUser ? "bg-primary/20" : "bg-primary/10 border border-primary/20"
      )}>
        {isUser
          ? <User className="w-4 h-4 text-primary" />
          : <Bot className="w-4 h-4 text-primary" />
        }
      </div>

      {/* Content */}
      <div className={cn("flex-1 max-w-[80%] space-y-1", isUser && "flex flex-col items-end")}>
        {/* Tool calls indicator */}
        {!isUser && message.tool_calls && message.tool_calls.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-1">
            {message.tool_calls.map((tc, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs">
                {TOOL_ICONS[tc.tool] ?? <Globe className="w-3 h-3" />}
                {tc.tool.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}

        {/* Bubble */}
        <div className={cn(
          "px-4 py-3 rounded-2xl text-sm leading-relaxed",
          isUser
            ? "bg-primary text-white rounded-tr-sm"
            : "bg-card border border-border rounded-tl-sm"
        )}>
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose-chat">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Sources */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {message.sources.slice(0, 3).map((src, i) => (
              <a
                key={i}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted border border-border text-xs text-muted-foreground hover:text-foreground hover:border-primary/40 transition"
              >
                <Globe className="w-3 h-3" />
                {src.title || new URL(src.url).hostname}
              </a>
            ))}
          </div>
        )}

        {/* Meta */}
        <div className={cn(
          "flex items-center gap-2 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity",
          isUser && "justify-end"
        )}>
          <span>{formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}</span>
          {message.latency_ms && <span>· {(message.latency_ms / 1000).toFixed(1)}s</span>}
        </div>
      </div>
    </div>
  );
}
