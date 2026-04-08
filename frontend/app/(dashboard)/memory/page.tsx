"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Brain, Plus, Trash2, Search, Tag } from "lucide-react";
import { memoryApi } from "@/lib/api";
import type { MemoryFact } from "@/types";

const CATEGORIES = ["general", "preference", "context", "fact", "work", "personal"];

export default function MemoryPage() {
  const qc = useQueryClient();
  const [newFact, setNewFact] = useState("");
  const [category, setCategory] = useState("general");
  const [search, setSearch] = useState("");

  const { data: facts = [], isLoading } = useQuery<MemoryFact[]>({
    queryKey: ["memory"],
    queryFn: () => memoryApi.list().then((r) => r.data),
  });

  const addMutation = useMutation({
    mutationFn: () => memoryApi.add(newFact, category),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["memory"] }); setNewFact(""); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => memoryApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["memory"] }),
  });

  const filtered = facts.filter((f) =>
    !search || f.fact.toLowerCase().includes(search.toLowerCase()) || f.category.includes(search)
  );

  const CATEGORY_COLORS: Record<string, string> = {
    general: "bg-gray-500/15 text-gray-400",
    preference: "bg-purple-500/15 text-purple-400",
    context: "bg-blue-500/15 text-blue-400",
    fact: "bg-green-500/15 text-green-400",
    work: "bg-orange-500/15 text-orange-400",
    personal: "bg-pink-500/15 text-pink-400",
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-3xl mx-auto w-full">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <Brain className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Memory</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Facts I remember about you across all conversations. {facts.length} facts stored.
        </p>
      </div>

      {/* Add fact */}
      <div className="bg-card border border-border rounded-xl p-4 mb-6 space-y-3">
        <h2 className="font-semibold text-sm">Add Memory Fact</h2>
        <textarea
          value={newFact}
          onChange={(e) => setNewFact(e.target.value)}
          placeholder="e.g. Prefers Python over JavaScript. Works as a data scientist."
          rows={2}
          className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-1.5 bg-muted border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button
            onClick={() => addMutation.mutate()}
            disabled={!newFact.trim() || addMutation.isPending}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            {addMutation.isPending ? "Adding…" : "Add"}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search memory…"
          className="w-full pl-9 pr-4 py-2 bg-muted border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Facts list */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Brain className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No memory facts yet</p>
          <p className="text-sm">Add facts above or chat — I'll learn automatically.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((fact) => (
            <div key={fact.id} className="group flex items-start gap-3 bg-card border border-border rounded-xl px-4 py-3 hover:border-primary/30 transition">
              <Tag className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm">{fact.fact}</p>
                <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${CATEGORY_COLORS[fact.category] || CATEGORY_COLORS.general}`}>
                  {fact.category}
                </span>
              </div>
              <button
                onClick={() => deleteMutation.mutate(fact.id)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-400 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
