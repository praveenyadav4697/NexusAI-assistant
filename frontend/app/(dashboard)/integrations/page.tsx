"use client";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plug, Plus, Trash2, RefreshCw, Search, ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Label, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton, EmptyState, ErrorState } from "@/components/ui/feedback";
import { integrationsApi } from "@/lib/endpoints";
import { apiErrorMessage } from "@/lib/api";

type TabValue = "all" | "connected" | "inactive";

const tabItems = [
  { value: "all" as TabValue, label: "All" },
  { value: "connected" as TabValue, label: "Connected" },
  { value: "inactive" as TabValue, label: "Inactive" },
];

export default function IntegrationsPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("productivity");
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["integrations"],
    queryFn: integrationsApi.list,
  });

  const create = useMutation({
    mutationFn: () =>
      integrationsApi.create({
        name,
        description: desc || undefined,
        category,
        config: {},
      }),
    onSuccess: () => {
      setName("");
      setDesc("");
      setCreating(false);
      qc.invalidateQueries({ queryKey: ["integrations"] });
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => integrationsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["integrations"] }),
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const sync = useMutation({
    mutationFn: (id: string) => integrationsApi.sync(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["integrations"] }),
  });

  const filtered = useMemo(() => {
    let list = data ?? [];
    if (tab !== "all") {
      list = list.filter((i) =>
        tab === "connected" ? i.status === "connected" : i.status !== "connected",
      );
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q),
      );
    }
    return list;
  }, [data, tab, search]);

  return (
    <>
      <TopBar title="Integrations" subtitle="Connect external services." />
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
        {/* KPI */}
        <section className="grid grid-cols-3 gap-3">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-xl font-semibold tracking-tight mt-1">{data?.length ?? 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Connected</p>
            <p className="text-xl font-semibold tracking-tight mt-1 text-success">
              {data?.filter((i) => i.status === "connected").length ?? 0}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Inactive</p>
            <p className="text-xl font-semibold tracking-tight mt-1 text-muted-foreground">
              {data?.filter((i) => i.status !== "connected").length ?? 0}
            </p>
          </Card>
        </section>

        {/* Tabs + Search + Create */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Tabs items={tabItems} value={tab} onValueChange={(v) => setTab(v as TabValue)} />
            <div className="relative w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="pl-10 h-9"
              />
            </div>
          </div>
          <Button variant="gradient" onClick={() => setCreating((v) => !v)}>
            <Plus className="h-4 w-4 mr-1.5" />
            Add Integration
          </Button>
        </div>

        {/* Create Form */}
        {creating && (
          <Card>
            <CardHeader>
              <CardTitle>New integration</CardTitle>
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="int-name">Name</Label>
                    <Input
                      id="int-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Notion workspace"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="int-cat">Category</Label>
                    <Select
                      id="int-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="productivity">Productivity</option>
                      <option value="communication">Communication</option>
                      <option value="storage">Storage</option>
                      <option value="crm">CRM</option>
                      <option value="custom">Custom</option>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="int-desc">Description</Label>
                  <Textarea
                    id="int-desc"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="Optional context."
                    rows={2}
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
                  <Button type="submit" variant="primary" loading={create.isPending} disabled={!name.trim()}>
                    Create
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Integrations List */}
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
                  message="Couldn't load integrations."
                  onRetry={() => qc.invalidateQueries({ queryKey: ["integrations"] })}
                />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<Plug className="h-5 w-5" />}
                title={search || tab !== "all" ? "No matching integrations" : "No integrations yet"}
                description="Connect external services to extend NexusAI."
              />
            ) : (
              <ul className="divide-y divide-border">
                {filtered.map((i) => (
                  <li
                    key={i.id}
                    className="flex items-center gap-3 px-5 py-4 hover:bg-muted/20 transition-colors group"
                  >
                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                      <Plug className="h-4.5 w-4.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{i.name}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {i.description || "No description"}
                        {i.last_sync &&
                          ` · Last synced ${formatDistanceToNow(new Date(i.last_sync), { addSuffix: true })}`}
                      </p>
                    </div>
                    <Badge tone="muted">{i.category}</Badge>
                    <Badge tone={i.status === "connected" ? "success" : "muted"} dot>
                      {i.status}
                    </Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => sync.mutate(i.id)}
                      disabled={sync.isPending}
                      aria-label="Sync"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("Remove this integration?")) remove.mutate(i.id);
                      }}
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
      </div>
    </>
  );
}
