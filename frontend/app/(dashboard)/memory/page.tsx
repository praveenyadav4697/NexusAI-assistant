"use client";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Brain, Plus, Trash2, Search, Lightbulb } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton, EmptyState, ErrorState } from "@/components/ui/feedback";
import { memoryApi } from "@/lib/endpoints";
import { apiErrorMessage } from "@/lib/api";

export default function MemoryPage() {
  const qc = useQueryClient();
  const [fact, setFact] = useState("");
  const [category, setCategory] = useState("general");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["memory"],
    queryFn: memoryApi.list,
  });

  const add = useMutation({
    mutationFn: () => memoryApi.add({ fact, category }),
    onSuccess: () => {
      setFact("");
      qc.invalidateQueries({ queryKey: ["memory"] });
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => memoryApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["memory"] }),
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const categories = Array.from(new Set(data?.map((m) => m.category) ?? [])).sort();

  const filtered = useMemo(() => {
    const items = data ?? [];
    let result = items;
    if (filterCategory !== "all") {
      result = result.filter((m) => m.category === filterCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (m) =>
          m.fact.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q),
      );
    }
    return result;
  }, [data, filterCategory, search]);

  return (
    <>
      <TopBar title="Memory" subtitle="Personalize responses with persistent facts." />
      <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6">
        {/* Add Memory */}
        <Card>
          <CardHeader>
            <CardTitle>Add a memory</CardTitle>
            <CardDescription>
              Store facts that help NexusAI personalize responses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!fact.trim()) return;
                add.mutate();
              }}
              className="space-y-3"
            >
              <Input
                value={fact}
                onChange={(e) => setFact(e.target.value)}
                placeholder="I prefer concise responses with bullet points."
              />
              <div className="flex gap-2">
                <Select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex-1"
                >
                  <option value="general">General</option>
                  <option value="preferences">Preferences</option>
                  <option value="profile">Profile</option>
                  <option value="work">Work</option>
                </Select>
                <Button
                  type="submit"
                  variant="gradient"
                  loading={add.isPending}
                  disabled={!fact.trim()}
                >
                  <Plus className="h-4 w-4 mr-1.5" />
                  Add
                </Button>
              </div>
              {error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2">
                  <p className="text-xs text-destructive">{error}</p>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="relative flex-1 w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories…"
              className="pl-10 h-9"
            />
          </div>
          <Select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="sm:w-40 h-9"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>

        {/* Memory List */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-6">
                <ErrorState
                  message="Couldn't load memory."
                  onRetry={() => qc.invalidateQueries({ queryKey: ["memory"] })}
                />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<Brain className="h-5 w-5" />}
                title={
                  search || filterCategory !== "all"
                    ? "No matching memories"
                    : "No memories yet"
                }
                description={
                  search || filterCategory !== "all"
                    ? "Try adjusting your filters."
                    : "Add a fact to personalize your assistant."
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {filtered.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/20 transition-colors group"
                  >
                    <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                      <Lightbulb className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">{m.fact}</p>
                    </div>
                    <Badge tone="muted">{m.category}</Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => remove.mutate(m.id)}
                      aria-label="Delete"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5 justify-center">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setFilterCategory(c === filterCategory ? "all" : c)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  filterCategory === c
                    ? "bg-primary/15 text-primary border border-primary/25"
                    : "bg-muted/60 text-muted-foreground border border-border/60 hover:text-foreground"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
