"use client";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  MessageSquare,
  Database,
  Coins,
  Receipt,
  Brain,
  FileText,
  Clock,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  CartesianGrid,
} from "recharts";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/feedback";
import { analyticsApi, dashboardApi, memoryApi } from "@/lib/endpoints";
import { formatDistanceToNow } from "date-fns";

export default function DashboardPage() {
  const overview = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: analyticsApi.overview,
  });
  const stats = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: dashboardApi.stats,
  });
  const memory = useQuery({
    queryKey: ["memory"],
    queryFn: memoryApi.list,
  });

  const topDocs = stats.data?.top_documents ?? [];
  const usageByModel = stats.data?.usage_by_model ?? [];
  const o = overview.data;

  // Build chart data
  const chartData = useMemo(
    () =>
      (stats.data?.conversations_over_time ?? []).map((d) => ({
        date: d.date,
        count: d.count,
      })),
    [stats.data],
  );

  return (
    <>
      <TopBar title="Dashboard" subtitle="A snapshot of your workspace" />

      <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat
            label="Sessions"
            value={overview.isLoading ? "—" : o?.total_sessions ?? 0}
            icon={MessageSquare}
            delta={stats.data?.conversations_change}
            deltaLabel="vs last period"
          />
          <Stat
            label="Messages"
            value={overview.isLoading ? "—" : o?.total_messages ?? 0}
            icon={Database}
          />
          <Stat
            label="Tokens used"
            value={
              overview.isLoading
                ? "—"
                : ((o?.total_tokens_in ?? 0) + (o?.total_tokens_out ?? 0)).toLocaleString()
            }
            icon={Coins}
            hint={`in ${(o?.total_tokens_in ?? 0).toLocaleString()} · out ${(o?.total_tokens_out ?? 0).toLocaleString()}`}
          />
          <Stat
            label="Spend"
            value={
              overview.isLoading
                ? "—"
                : `$${o?.total_cost_usd?.toFixed?.(2) ?? "0.00"}`
            }
            icon={Receipt}
          />
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Conversations Over Time */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Conversations over time</CardTitle>
            </CardHeader>
            <CardContent>
              {stats.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : chartData.length === 0 ? (
                <EmptyState
                  icon={<MessageSquare className="h-5 w-5" />}
                  title="No activity yet"
                  description="Start a conversation to see it here."
                  action={
                    <Link href="/chat">
                      <Button variant="gradient" size="sm">
                        Start chatting
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="dashMsgs" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#7C3AED" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                      <XAxis
                        dataKey="date"
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        tickFormatter={(v: string) => v.slice(5)}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <RTooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 10,
                          fontSize: 12,
                          boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                        }}
                        labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 500 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#7C3AED"
                        strokeWidth={2}
                        fill="url(#dashMsgs)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Memory + Quick Actions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Memory</CardTitle>
              </CardHeader>
              <CardContent>
                {memory.isLoading ? (
                  <Skeleton className="h-20 w-full" />
                ) : memory.error ? (
                  <ErrorState message="Couldn't load memory." />
                ) : (
                  <>
                    <p className="text-2xl font-semibold tracking-tight">
                      {memory.data?.length ?? 0}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      facts stored about you
                    </p>
                    <Link
                      href="/memory"
                      className="text-xs text-primary hover:underline mt-3 inline-block"
                    >
                      Manage memory →
                    </Link>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>System Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <StatusRow label="API" status="healthy" />
                <StatusRow label="Memory" status="healthy" />
                <StatusRow label="Search" status="healthy" />
                <StatusRow label="Rate Limiter" status="healthy" />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Top Documents + Usage by Model */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Top Documents</CardTitle>
            </CardHeader>
            <CardContent>
              {stats.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : topDocs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No document data yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {topDocs.slice(0, 5).map((d) => (
                    <li
                      key={d.filename}
                      className="flex items-center justify-between py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="text-sm truncate">{d.filename}</span>
                      </div>
                      <Badge tone="muted">{d.count}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Usage by Model</CardTitle>
            </CardHeader>
            <CardContent>
              {stats.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : usageByModel.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No model data yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {usageByModel.map((m) => (
                    <li
                      key={m.model}
                      className="flex items-center justify-between py-2"
                    >
                      <span className="text-sm">{m.model}</span>
                      <Badge tone="primary">{m.count} calls</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Quick Actions */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <QuickAction
            href="/chat"
            title="Start a conversation"
            description="Ask NexusAI anything — search the web or pull from your knowledge base."
            icon={MessageSquare}
          />
          <QuickAction
            href="/documents"
            title="Upload a document"
            description="Ground responses in your own knowledge — PDF, DOCX, TXT, and more."
            icon={FileText}
          />
        </section>
      </div>
    </>
  );
}

function StatusRow({ label, status }: { label: string; status: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <Badge tone="success" dot>
        {status}
      </Badge>
    </div>
  );
}

function QuickAction({
  href,
  title,
  description,
  icon: Icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: typeof MessageSquare;
}) {
  return (
    <Link href={href} className="block group">
      <Card className="p-5 hover:border-primary/40 transition-all duration-200 group-hover:shadow-[0_4px_16px_-4px_rgba(108,60,255,0.15)]">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
            <Icon className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-medium group-hover:text-primary transition-colors">
              {title}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {description}
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}
