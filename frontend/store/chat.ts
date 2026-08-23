"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ChatSession } from "@/types";

interface ChatState {
  sessions: ChatSession[];
  activeSessionId: string | null;
  setSessions: (sessions: ChatSession[]) => void;
  upsertSession: (session: ChatSession) => void;
  removeSession: (id: string) => void;
  setActiveSession: (id: string | null) => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      sessions: [],
      activeSessionId: null,
      setSessions: (sessions) => set({ sessions }),
      upsertSession: (session) =>
        set((state) => {
          const idx = state.sessions.findIndex((s) => s.id === session.id);
          if (idx === -1) return { sessions: [session, ...state.sessions] };
          const next = state.sessions.slice();
          next[idx] = session;
          return { sessions: next };
        }),
      removeSession: (id) =>
        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== id),
          activeSessionId:
            state.activeSessionId === id ? null : state.activeSessionId,
        })),
      setActiveSession: (id) => set({ activeSessionId: id }),
    }),
    { name: "nexusai-chat" },
  ),
);