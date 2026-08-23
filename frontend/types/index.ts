// Aligned to backend/app/api/v1/schemas/all.py

// ---------- Chat ----------
export interface SendMessageRequest {
  session_id?: string;
  message: string;
  enable_web_search?: boolean;
  enable_memory?: boolean;
  kb_id?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  tool_calls?: unknown[] | null;
  sources?: unknown[] | null;
  tokens_used?: number | null;
  latency_ms?: number | null;
  created_at: string;
}

export interface ChatSession {
  id: string;
  title: string | null;
  summary: string | null;
  is_archived: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface SessionDetail extends ChatSession {
  messages: Message[];
}

// ---------- Memory ----------
export interface MemoryFact {
  id: string;
  fact: string;
  category: string;
}

export interface AddMemoryRequest {
  fact: string;
  category?: string;
}

// ---------- Usage ----------
export interface UsageSummary {
  total_messages: number;
  total_tokens_in: number;
  total_tokens_out: number;
  total_cost_usd: number;
  period: string;
}

// ---------- Knowledge ----------
export interface KnowledgeBase {
  id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocumentItem {
  id: string;
  kb_id: string;
  filename: string;
  file_type: string;
  file_size: number | null;
  status: string;
  chunk_count: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

// ---------- API Keys ----------
export interface APIKeyItem {
  id: string;
  name: string;
  provider: string;
  is_active: boolean;
  last_used: string | null;
  created_at: string;
  key_masked?: string | null;
}

export interface APIKeyCreateRequest {
  name: string;
  key: string;
  provider: string;
}

// ---------- Analytics ----------
export interface AnalyticsOverview {
  total_sessions: number;
  total_messages: number;
  total_tokens_in: number;
  total_tokens_out: number;
  total_cost_usd: number;
  avg_session_length: number;
}

export interface DailyUsage {
  date: string;
  messages: number;
  tokens_in: number;
  tokens_out: number;
  cost: number;
}

// ---------- Integrations ----------
export interface IntegrationItem {
  id: string;
  name: string;
  description: string | null;
  category: string;
  status: string;
  last_sync: string | null;
  created_at: string;
  updated_at: string;
}

export interface IntegrationCreateRequest {
  name: string;
  description?: string;
  category: string;
  config?: Record<string, unknown>;
}

// ---------- Settings ----------
export interface SettingsData {
  assistant_name: string | null;
  default_language: string | null;
  timezone: string | null;
  date_format: string | null;
  enable_markdown: boolean;
  auto_save: boolean;
  show_suggestions: boolean;
  enable_code_highlight: boolean;
  theme: string | null;
  primary_color: string | null;
}

// ---------- Profile ----------
export interface ProfileData {
  id: string;
  email: string;
  name: string | null;
  plan: string;
  created_at: string;
  timezone: string | null;
  language: string | null;
}

// ---------- SSE streaming tokens ----------
export interface StreamToken {
  type: "token" | "done" | "error" | "sources" | "metadata" | "tool_call" | "tool_result";
  content?: string;
  sources?: unknown[];
  metadata?: Record<string, unknown>;
  error?: string;
  code?: string;
  message?: string;
  retryable?: boolean;
  tool_calls?: unknown[];
  latency_ms?: number;
}