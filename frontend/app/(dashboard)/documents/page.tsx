"use client";
import { useRef, useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, Upload, Trash2, Search, Filter } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton, EmptyState, ErrorState } from "@/components/ui/feedback";
import { documentsApi, knowledgeApi } from "@/lib/endpoints";
import { apiErrorMessage } from "@/lib/api";
import type { DocumentItem } from "@/types";

type TabValue = "all" | "ready" | "processing" | "failed";

const tabItems = [
  { value: "all" as TabValue, label: "All Documents" },
  { value: "ready" as TabValue, label: "Processed" },
  { value: "processing" as TabValue, label: "Processing" },
  { value: "failed" as TabValue, label: "Failed" },
];

function fileTypeBadgeColor(type: string) {
  const t = type.toLowerCase();
  if (t === "pdf") return "destructive";
  if (t.includes("doc")) return "primary";
  if (t === "txt" || t === "md") return "muted";
  if (t.includes("sheet") || t === "csv") return "success";
  return "muted";
}

export default function DocumentsPage() {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [kbId, setKbId] = useState<string>("");
  const [tab, setTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const knowledge = useQuery({
    queryKey: ["knowledge"],
    queryFn: knowledgeApi.list,
  });

  const documents = useQuery({
    queryKey: ["documents", kbId],
    queryFn: () => documentsApi.list(kbId || undefined),
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      if (kbId) form.append("kb_id", kbId);
      form.append("file", file);
      return documentsApi.upload(form);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      if (inputRef.current) inputRef.current.value = "";
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => documentsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents"] }),
    onError: (e) => setError(apiErrorMessage(e)),
  });

  const filtered = useMemo(() => {
    const docs = documents.data ?? [];
    let result = docs;
    if (tab !== "all") {
      result = result.filter((d) => d.status === tab);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((d) => d.filename.toLowerCase().includes(q));
    }
    return result;
  }, [documents.data, tab, search]);

  return (
    <>
      <TopBar title="Documents" subtitle="Upload and manage source files." />
      <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
        {/* Upload Card */}
        <Card>
          <CardHeader>
            <CardTitle>Upload a document</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <Select
                value={kbId}
                onChange={(e) => setKbId(e.target.value)}
                className="sm:w-64"
              >
                <option value="">Default knowledge base</option>
                {knowledge.data?.map((kb) => (
                  <option key={kb.id} value={kb.id}>
                    {kb.name}
                  </option>
                ))}
              </Select>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md,.csv,.xlsx,.pptx"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) upload.mutate(file);
                }}
                className="hidden"
              />
              <Button
                variant="primary"
                onClick={() => inputRef.current?.click()}
                loading={upload.isPending}
              >
                <Upload className="h-4 w-4 mr-1.5" />
                Upload file
              </Button>
            </div>
            {error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2 mt-3">
                <p className="text-xs text-destructive">{error}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs + Search */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <Tabs items={tabItems} value={tab} onValueChange={(v) => setTab(v as TabValue)} />
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files…"
              className="pl-10 h-9"
            />
          </div>
        </div>

        {/* Documents List */}
        <Card>
          <CardContent className="p-0">
            {documents.isLoading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : documents.isError ? (
              <div className="p-6">
                <ErrorState
                  message="Couldn't load documents."
                  onRetry={() => qc.invalidateQueries({ queryKey: ["documents"] })}
                />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title={search || tab !== "all" ? "No matching documents" : "No documents uploaded"}
                description={
                  search || tab !== "all"
                    ? "Try adjusting your filters."
                    : "Upload a PDF, DOCX, or TXT to ground answers in your data."
                }
              />
            ) : (
              <>
                {/* Table header */}
                <div className="hidden md:grid grid-cols-[1fr_100px_120px_80px_48px] gap-3 px-5 py-2.5 border-b border-border/60 text-[11px] uppercase tracking-wider text-muted-foreground/70 font-semibold">
                  <span>File</span>
                  <span>Type</span>
                  <span>Status</span>
                  <span>Chunks</span>
                  <span />
                </div>
                <ul className="divide-y divide-border">
                  {filtered.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/20 transition-colors"
                    >
                      <div className="h-9 w-9 rounded-lg bg-muted text-muted-foreground grid place-items-center shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {d.filename}
                        </p>
                        <p className="text-xs text-muted-foreground md:hidden">
                          {d.file_type.toUpperCase()} · {d.chunk_count} chunks ·{" "}
                          {formatDistanceToNow(new Date(d.updated_at), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                      <div className="hidden md:block">
                        <Badge tone={fileTypeBadgeColor(d.file_type)}>
                          {d.file_type.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="hidden md:block">
                        <StatusBadge status={d.status} />
                      </div>
                      <div className="hidden md:block text-sm text-muted-foreground">
                        {d.chunk_count}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Delete this document?")) remove.mutate(d.id);
                        }}
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "ready"
      ? "success"
      : status === "failed"
        ? "destructive"
        : "warning";
  return (
    <Badge tone={tone} dot>
      {status}
    </Badge>
  );
}
