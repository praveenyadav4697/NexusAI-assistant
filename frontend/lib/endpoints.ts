"use client";
import { api } from "./api";
import type {
  AddMemoryRequest,
  AnalyticsOverview,
  APIKeyCreateRequest,
  APIKeyItem,
  ChatSession,
  DailyUsage,
  DocumentItem,
  IntegrationCreateRequest,
  IntegrationItem,
  KnowledgeBase,
  MemoryFact,
  Message,
  ProfileData,
  SendMessageRequest,
  SessionDetail,
  SettingsData,
  UsageSummary,
} from "@/types";

// ---------- Chat ----------
export const chatApi = {
  listSessions: () =>
    api.get<ChatSession[]>("/chat/sessions").then((r) => r.data),
  createSession: (title?: string) =>
    api.post<ChatSession>("/chat/sessions", { title }).then((r) => r.data),
  getSession: (id: string) =>
    api.get<SessionDetail>(`/chat/sessions/${id}`).then((r) => r.data),
  deleteSession: (id: string) =>
    api.delete(`/chat/sessions/${id}`).then((r) => r.data),
  sendMessage: (body: SendMessageRequest) =>
    api.post<Message>("/chat/message", body).then((r) => r.data),
  streamMessage: (body: SendMessageRequest) =>
    api.post("/chat/message", body, { responseType: "stream" }).then((r) => r.data),
};

// ---------- Memory ----------
export const memoryApi = {
  list: () => api.get<MemoryFact[]>("/memory").then((r) => r.data),
  add: (body: AddMemoryRequest) => api.post<MemoryFact>("/memory", body).then((r) => r.data),
  remove: (id: string) => api.delete(`/memory/${id}`).then((r) => r.data),
  search: (query: string, top_k = 5) =>
    api.post<MemoryFact[]>("/memory/search", { query, top_k }).then((r) => r.data),
};

// ---------- Usage ----------
export const usageApi = {
  summary: (period = "30d") =>
    api.get<UsageSummary>("/usage/summary", { params: { period } }).then((r) => r.data),
};

// ---------- Knowledge ----------
export const knowledgeApi = {
  list: () => api.get<KnowledgeBase[]>("/knowledge-bases").then((r) => r.data),
  create: (name: string, description?: string) =>
    api.post<KnowledgeBase>("/knowledge-bases", { name, description }).then((r) => r.data),
  get: (id: string) => api.get<KnowledgeBase>(`/knowledge-bases/${id}`).then((r) => r.data),
  remove: (id: string) => api.delete(`/knowledge-bases/${id}`).then((r) => r.data),
};

// ---------- Documents ----------
export const documentsApi = {
  list: (kb_id?: string) =>
    api.get<DocumentItem[]>("/documents", { params: kb_id ? { kb_id } : {} }).then((r) => r.data),
  upload: (form: FormData) =>
    api.post<DocumentItem>("/documents/upload", form).then((r) => r.data),
  remove: (id: string) => api.delete(`/documents/${id}`).then((r) => r.data),
};

// ---------- API Keys ----------
export const apiKeysApi = {
  list: () => api.get<APIKeyItem[]>("/api-keys").then((r) => r.data),
  create: (body: APIKeyCreateRequest) =>
    api.post<APIKeyItem>("/api-keys", body).then((r) => r.data),
  remove: (id: string) => api.delete(`/api-keys/${id}`).then((r) => r.data),
};

// ---------- Analytics ----------
export const analyticsApi = {
  overview: () => api.get<AnalyticsOverview>("/analytics/overview").then((r) => r.data),
  daily: (days = 30) =>
    api.get<DailyUsage[]>("/analytics/daily", { params: { days } }).then((r) => r.data),
};

// ---------- Dashboard ----------
export const dashboardApi = {
  stats: async () => {
    const [summary, metrics] = await Promise.all([
      api.get<{
        total_conversations: number;
        documents_indexed: number;
        api_calls: number;
        success_rate: number;
        avg_response_time: number;
        conversations_change: number;
        documents_change: number;
        api_calls_change: number;
      }>("/dashboard/summary").then((r) => r.data),
      api.get<{
        conversations_over_time: Array<{ date: string; count: number }>;
        top_documents: Array<{ filename: string; count: number }>;
        usage_by_model: Array<{ model: string; count: number }>;
        source_distribution: Array<{ source: string; count: number }>;
      }>("/dashboard/metrics").then((r) => r.data),
    ]);
    return { ...summary, ...metrics };
  },
};

// ---------- Integrations ----------
export const integrationsApi = {
  list: () => api.get<IntegrationItem[]>("/integrations").then((r) => r.data),
  create: (body: IntegrationCreateRequest) =>
    api.post<IntegrationItem>("/integrations", body).then((r) => r.data),
  remove: (id: string) => api.delete(`/integrations/${id}`).then((r) => r.data),
  sync: (id: string) => api.post(`/integrations/${id}/sync`).then((r) => r.data),
};

// ---------- Settings ----------
export const settingsApi = {
  get: () => api.get<SettingsData>("/settings").then((r) => r.data),
  update: (body: Partial<SettingsData>) =>
    api.put<SettingsData>("/settings", body).then((r) => r.data),
};

// ---------- Profile ----------
export const profileApi = {
  get: () => api.get<ProfileData>("/profile").then((r) => r.data),
  update: (body: Partial<ProfileData>) =>
    api.put<ProfileData>("/profile", body).then((r) => r.data),
};