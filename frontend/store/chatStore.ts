import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, ChatSession, Message } from "@/types";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      setAuth: (user, accessToken, refreshToken) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("access_token", accessToken);
          localStorage.setItem("refresh_token", refreshToken);
        }
        set({ user, accessToken });
      },
      clearAuth: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
        }
        set({ user: null, accessToken: null });
      },
    }),
    { name: "nexusai-auth", partialize: (s) => ({ user: s.user, accessToken: s.accessToken }) }
  )
);

// ---- Chat Store ----
interface StreamingState {
  content: string;
  isStreaming: boolean;
  activeTool: string | null;
  sources: Array<{ url: string; title?: string }>;
}

interface ChatStore {
  sessions: ChatSession[];
  activeSessionId: string | null;
  messages: Message[];
  streaming: StreamingState;
  setSessions: (sessions: ChatSession[]) => void;
  setActiveSession: (id: string | null) => void;
  setMessages: (messages: Message[]) => void;
  appendMessage: (message: Message) => void;
  startStreaming: () => void;
  appendToken: (token: string) => void;
  setActiveTool: (tool: string | null) => void;
  setSources: (sources: Array<{ url: string; title?: string }>) => void;
  finishStreaming: (fullContent: string) => void;
  addSession: (session: ChatSession) => void;
  removeSession: (id: string) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  sessions: [],
  activeSessionId: null,
  messages: [],
  streaming: { content: "", isStreaming: false, activeTool: null, sources: [] },

  setSessions: (sessions) => set({ sessions }),
  setActiveSession: (id) => set({ activeSessionId: id }),
  setMessages: (messages) => set({ messages }),
  appendMessage: (message) => set((s) => ({ messages: [...s.messages, message] })),

  startStreaming: () =>
    set({ streaming: { content: "", isStreaming: true, activeTool: null, sources: [] } }),

  appendToken: (token) =>
    set((s) => ({
      streaming: { ...s.streaming, content: s.streaming.content + token },
    })),

  setActiveTool: (tool) =>
    set((s) => ({ streaming: { ...s.streaming, activeTool: tool } })),

  setSources: (sources) =>
    set((s) => ({ streaming: { ...s.streaming, sources } })),

  finishStreaming: (fullContent) =>
    set((s) => ({
      streaming: { ...s.streaming, isStreaming: false, content: "", activeTool: null },
      messages: [
        ...s.messages,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: fullContent,
          sources: s.streaming.sources,
          created_at: new Date().toISOString(),
        } as Message,
      ],
    })),

  addSession: (session) =>
    set((s) => ({ sessions: [session, ...s.sessions] })),

  removeSession: (id) =>
    set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),
}));
