export interface User {
  id: string;
  email: string;
  name: string;
  plan: "free" | "pro" | "enterprise";
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ToolCall[];
  sources?: Source[];
  tokens_used?: number;
  latency_ms?: number;
  created_at: string;
}

export interface ToolCall {
  tool: string;
  input: Record<string, unknown>;
}

export interface Source {
  url: string;
  title?: string;
}

export interface ChatSession {
  id: string;
  title: string | null;
  summary: string | null;
  is_archived: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
  messages?: Message[];
}

export interface MemoryFact {
  id: string;
  fact: string;
  category: string;
}

export interface UsageSummary {
  total_messages: number;
  total_tokens_in: number;
  total_tokens_out: number;
  total_cost_usd: number;
  period: string;
}

// SSE Event types
export type SSEEvent =
  | { type: "session"; session_id: string }
  | { type: "tool_call"; tool: string; query: string }
  | { type: "tool_result"; tool: string; sources: Source[] }
  | { type: "token"; content: string }
  | { type: "done"; full_response: string; sources: Source[]; tool_calls: ToolCall[]; latency_ms: number }
  | { type: "error"; message: string };
