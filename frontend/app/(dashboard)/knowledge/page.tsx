"use client";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Library, Trash2, FileText, Layers, Clock, Search } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton, EmptyState, ErrorState } from "@/components/ui/feedback";
import { knowledgeApi, documentsApi } from "@/lib/endpoints";
import { apiErrorMessage } from "@/lib/api";

export default function KnowledgePage() {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["knowledge"],
    queryFn: knowledgeApi.list,
  });

  const docs = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsApi.list(),
  });

  const create = useMutation({
    mutationFn: () => knowledgeApi.create(name, desc || undefined),
    onSuccess: () => {
      setName("");
      setDesc("");
      setCreating(false);
      qc.invalidateQueries({ queryKey: ["knowledge"] });
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => knowledgeApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["knowledge"] }),
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const totalDocs = docs.data?.length ?? 0;
  const filtered = useMemo(() => {
    if (!data) return [];
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter(
      (kb) =>
        kb.name.toLowerCase().includes(q) ||
        kb.description?.toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <>
      <TopBar title="Knowledge Base" subtitle="Group your documents into bases." />
      <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label="Total Sources" value={data?.length ?? 0} icon={Library} />
          <Stat label="Total Documents" value={totalDocs} icon={FileText} />
          <Stat
            label="Total Chunks"
            value={docs.data?.reduce((sum, d) => sum + d.chunk_count, 0) ?? 0}
            icon={Layers}
          />
          <Stat
            label="Last Updated"
            value={
              data?.[0]
                ? formatDistanceToNow(new Date(data[0].updated_at), { addSuffix: true })
                : "—"
            }
            icon={Clock}
          />
        </section>

        {/* Actions + Search */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sources…"
              className="pl-10 h-9"
            />
          </div>
          <Button variant="gradient" onClick={() => setCreating((v) => !v)}>
            <Plus className="h-4 w-4 mr-1.5" />
            Add New Source
          </Button>
        </div>

        {/* Create Form */}
        {creating && (
          <Card>
            <CardHeader>
              <CardTitle>New knowledge base</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim()) return;
                  create.mutate();
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="kb-name">Name</Label>
                  <Input
                    id="kb-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Product docs"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="kb-desc">Description</Label>
                  <Textarea
                    id="kb-desc"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="Optional context for this base."
                    rows={3}
                  />
                </div>
                {error && (
                  <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2">
                    <p className="text-xs text-destructive">{error}</p>
                  </div>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={create.isPending || !name.trim()}>
                    {create.isPending ? "Creating…" : "Create"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Sources List */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-6">
                <ErrorState
                  message="Couldn't load knowledge bases."
                  onRetry={() => qc.invalidateQueries({ queryKey: ["knowledge"] })}
                />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<Library className="h-5 w-5" />}
                title={search ? "No matching sources" : "No knowledge bases yet"}
                description={search ? "Try a different search term." : "Create one to organize your documents."}
              />
            ) : (
              <ul className="divide-y divide-border">
                {filtered.map((kb) => {
                  const docCount = docs.data?.filter((d) => d.kb_id === kb.id).length ?? 0;
                  return (
                    <li
                      key={kb.id}
                      className="flex items-center gap-3 px-5 py-4 hover:bg-muted/20 transition-colors group"
                    >
                      <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                        <Library className="h-4.5 w-4.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{kb.name}</p>
                          {kb.is_default && (
                            <Badge tone="primary" dot>
                              Default
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {kb.description || "No description"} ·{" "}
                          {docCount} documents ·{" "}
                          {formatDistanceToNow(new Date(kb.updated_at), { addSuffix: true })}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Delete this knowledge base?")) remove.mutate(kb.id);
                        }}
                        aria-label="Delete"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
