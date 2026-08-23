"use client";
import { isValidElement, memo, useState, type HTMLAttributes, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { User, Sparkles, Copy, Check } from "lucide-react";
import type { Message } from "@/types";
import { cn } from "@/lib/utils";

const MARKDOWN_PLUGINS = [remarkGfm];

export const MessageBubble = memo(function MessageBubble({
  message,
  isStreaming = false,
}: {
  message: Message;
  isStreaming?: boolean;
}) {
  const isUser = message.role === "user";
  const showTyping = message.role === "assistant" && isStreaming && !message.content;
  const showStreamingText = message.role === "assistant" && isStreaming && message.content;

  return (
    <article
      className={cn(
        "group flex gap-3 sm:gap-4 px-4 sm:px-6 py-4 [content-visibility:auto] [contain-intrinsic-size:1px_96px]",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      {!isUser && (
        <div className="h-8 w-8 shrink-0 rounded-xl grid place-items-center bg-gradient-to-br from-primary to-indigo-500 shadow-[0_4px_12px_-3px_rgba(108,60,255,0.5)]">
          <Sparkles className="h-4 w-4 text-white" strokeWidth={2.4} />
        </div>
      )}

      <div
        className={cn(
          "max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed border transition-all duration-150",
          isUser
            ? "bg-primary/90 text-white border-primary/30"
            : "bg-card/80 border-border/60 backdrop-blur-sm",
        )}
      >
        {showTyping ? (
          <TypingIndicator />
        ) : isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : showStreamingText ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <MarkdownContent content={message.content} />
        )}
      </div>

      {isUser && (
        <div className="h-8 w-8 shrink-0 rounded-xl grid place-items-center bg-muted border border-border/60">
          <User className="h-4 w-4 text-muted-foreground" />
        </div>
      )}
    </article>
  );
}, areMessageBubblePropsEqual);

function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="prose-invert">
      <ReactMarkdown remarkPlugins={MARKDOWN_PLUGINS} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
}

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: ReactNode }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary hover:underline underline-offset-2"
    >
      {children}
    </a>
  ),
  code({
    inline,
    className,
    children,
    ...props
  }: {
    inline?: boolean;
    className?: string;
    children?: ReactNode;
  } & HTMLAttributes<HTMLElement>) {
    if (inline) {
      return (
        <code
          className="px-1.5 py-0.5 rounded-md bg-muted text-[0.85em] font-mono text-primary/90"
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code className={cn("font-mono text-[0.85em]", className)} {...props}>
        {children}
      </code>
    );
  },
  pre: ({ children }: { children?: ReactNode }) => <CopyablePre>{children}</CopyablePre>,
  ul: ({ children }: { children?: ReactNode }) => (
    <ul className="list-disc pl-5 space-y-1 marker:text-muted-foreground/60">
      {children}
    </ul>
  ),
  ol: ({ children }: { children?: ReactNode }) => (
    <ol className="list-decimal pl-5 space-y-1 marker:text-muted-foreground/60">
      {children}
    </ol>
  ),
  h1: ({ children }: { children?: ReactNode }) => (
    <h1 className="text-lg font-semibold mt-3 mb-1.5 text-foreground">
      {children}
    </h1>
  ),
  h2: ({ children }: { children?: ReactNode }) => (
    <h2 className="text-base font-semibold mt-3 mb-1.5 text-foreground">
      {children}
    </h2>
  ),
  h3: ({ children }: { children?: ReactNode }) => (
    <h3 className="text-sm font-semibold mt-2.5 mb-1 text-foreground">
      {children}
    </h3>
  ),
  p: ({ children }: { children?: ReactNode }) => <p className="mb-2 last:mb-0">{children}</p>,
  blockquote: ({ children }: { children?: ReactNode }) => (
    <blockquote className="border-l-2 border-primary/40 pl-3 my-2 text-muted-foreground italic">
      {children}
    </blockquote>
  ),
  table: ({ children }: { children?: ReactNode }) => (
    <div className="overflow-x-auto my-3 rounded-lg border border-border/60">
      <table className="text-xs w-full">{children}</table>
    </div>
  ),
  th: ({ children }: { children?: ReactNode }) => (
    <th className="px-3 py-2 text-left font-medium bg-muted/50 border-b border-border/60">
      {children}
    </th>
  ),
  td: ({ children }: { children?: ReactNode }) => (
    <td className="px-3 py-2 border-b border-border/30">{children}</td>
  ),
};

function CopyablePre({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="relative my-3 rounded-xl bg-background/80 border border-border/60 overflow-hidden">
      <button
        onClick={() => {
          navigator.clipboard.writeText(getNodeText(children));
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-muted/80 border border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-success" /> Copied
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" /> Copy
          </>
        )}
      </button>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed">
        {children}
      </pre>
    </div>
  );
}

function getNodeText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }
  return "";
}

function areMessageBubblePropsEqual(
  prev: { message: Message; isStreaming?: boolean },
  next: { message: Message; isStreaming?: boolean },
) {
  return prev.message === next.message && prev.isStreaming === next.isStreaming;
}

function TypingIndicator() {
  return (
    <div
      className="flex items-center gap-1.5 py-1"
      aria-label="Assistant is typing"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-pulse-soft" />
      <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-pulse-soft [animation-delay:120ms]" />
      <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-pulse-soft [animation-delay:240ms]" />
    </div>
  );
}
