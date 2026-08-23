"use client";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Plus, Trash2, Copy, Check, Search, Eye, EyeOff } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton, EmptyState, ErrorState } from "@/components/ui/feedback";
import { apiKeysApi } from "@/lib/endpoints";
import { apiErrorMessage } from "@/lib/api";

export default function ApiKeysPage() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [provider, setProvider] = useState("openai");
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["api-keys"],
    queryFn: apiKeysApi.list,
  });

  const create = useMutation({
    mutationFn: () => apiKeysApi.create({ name, provider, key }),
    onSuccess: () => {
      setName("");
      setKey("");
      qc.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiKeysApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["api-keys"] }),
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const filtered = useMemo(() => {
    const keys = data ?? [];
    if (!search.trim()) return keys;
    const q = search.toLowerCase();
    return keys.filter(
      (k) =>
        k.name.toLowerCase().includes(q) ||
        k.provider.toLowerCase().includes(q),
    );
  }, [data, search]);

  function copyKey(id: string, masked: string) {
    navigator.clipboard.writeText(masked || "••••••••");
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <>
      <TopBar title="API Keys" subtitle="Manage your provider credentials." />
      <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6">
        {/* KPI */}
        <section className="grid grid-cols-3 gap-3">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Total Keys</p>
            <p className="text-xl font-semibold tracking-tight mt-1">{data?.length ?? 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Active</p>
            <p className="text-xl font-semibold tracking-tight mt-1 text-success">
              {data?.filter((k) => k.is_active).length ?? 0}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Providers</p>
            <p className="text-xl font-semibold tracking-tight mt-1">
              {new Set(data?.map((k) => k.provider) ?? []).size}
            </p>
          </Card>
        </section>

        {/* Create Form */}
        <Card>
          <CardHeader>
            <CardTitle>Add an API key</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim() || !key.trim()) return;
                create.mutate();
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="key-name">Name</Label>
                  <Input
                    id="key-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Production OpenAI"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="key-provider">Provider</Label>
                  <Select
                    id="key-provider"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="google">Google</option>
                    <option value="groq">Groq</option>
                    <option value="mistral">Mistral</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="key-value">Key</Label>
                <Input
                  id="key-value"
                  type="password"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="sk-…"
                />
              </div>
              {error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2">
                  <p className="text-xs text-destructive">{error}</p>
                </div>
              )}
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="gradient"
                  loading={create.isPending}
                  disabled={!name.trim() || !key.trim()}
                >
                  <Plus className="h-4 w-4 mr-1.5" />
                  Save key
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search API keys…"
            className="pl-10"
          />
        </div>

        {/* Keys List */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-6">
                <ErrorState
                  message="Couldn't load keys."
                  onRetry={() => qc.invalidateQueries({ queryKey: ["api-keys"] })}
                />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<KeyRound className="h-5 w-5" />}
                title={search ? "No matching keys" : "No keys yet"}
                description={search ? "Try a different search term." : "Add a provider key to enable responses."}
              />
            ) : (
              <ul className="divide-y divide-border">
                {filtered.map((k) => (
                  <li
                    key={k.id}
                    className="flex items-center gap-3 px-5 py-4 hover:bg-muted/20 transition-colors group"
                  >
                    <div className="h-9 w-9 rounded-lg bg-muted grid place-items-center shrink-0">
                      <KeyRound className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{k.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <code className="text-xs text-muted-foreground font-mono">
                          {k.key_masked || "••••••••••••"}
                        </code>
                        <button
                          onClick={() => copyKey(k.id, k.key_masked || "")}
                          className="text-muted-foreground/50 hover:text-foreground transition-colors"
                          title="Copy key"
                        >
                          {copiedId === k.id ? (
                            <Check className="h-3 w-3 text-success" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                    <Badge tone="muted">{k.provider}</Badge>
                    <Badge tone={k.is_active ? "success" : "muted"} dot>
                      {k.is_active ? "active" : "revoked"}
                    </Badge>
                    {k.last_used && (
                      <span className="hidden sm:block text-[11px] text-muted-foreground">
                        Used {formatDistanceToNow(new Date(k.last_used), { addSuffix: true })}
                      </span>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("Remove this key?")) remove.mutate(k.id);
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
