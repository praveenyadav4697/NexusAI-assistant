"use client";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton, ErrorState } from "@/components/ui/feedback";
import { analyticsApi } from "@/lib/endpoints";

type Range = "7" | "30" | "90";
const ranges: { value: Range; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const PIE_COLORS = ["#7C3AED", "#6366F1", "#4F46E5", "#818CF8", "#A78BFA"];

export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>("30");
  const days = Number(range);

  const overview = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: analyticsApi.overview,
  });
  const daily = useQuery({
    queryKey: ["analytics-daily", days],
    queryFn: () => analyticsApi.daily(days),
  });

  const chartData = useMemo(
    () =>
      (daily.data ?? []).map((d) => ({
        date: d.date,
        messages: d.messages,
        tokens: d.tokens_in + d.tokens_out,
        cost: d.cost,
      })),
    [daily.data],
  );

  const o = overview.data;

  return (
    <>
      <TopBar title="Analytics" subtitle="Trends across your conversations." />
      <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
        {/* Range selector */}
        <div className="flex justify-end">
          <Tabs
            items={ranges}
            value={range}
            onValueChange={(v) => setRange(v as Range)}
          />
        </div>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat
            label="Sessions"
            value={overview.isLoading ? "—" : o?.total_sessions ?? 0}
          />
          <Stat
            label="Messages"
            value={overview.isLoading ? "—" : o?.total_messages ?? 0}
          />
          <Stat
            label="Avg / session"
            value={
              overview.isLoading
                ? "—"
                : o?.avg_session_length?.toFixed?.(1) ?? "0.0"
            }
          />
          <Stat
            label="Spend"
            value={
              overview.isLoading
                ? "—"
                : `$${o?.total_cost_usd?.toFixed?.(2) ?? "0.00"}`
            }
          />
        </section>

        {/* Token breakdown */}
        <section className="grid grid-cols-2 gap-3">
          <Stat
            label="Tokens In"
            value={overview.isLoading ? "—" : (o?.total_tokens_in ?? 0).toLocaleString()}
            hint="Input tokens"
          />
          <Stat
            label="Tokens Out"
            value={overview.isLoading ? "—" : (o?.total_tokens_out ?? 0).toLocaleString()}
            hint="Output tokens"
          />
        </section>

        {/* Messages Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Messages per day</CardTitle>
          </CardHeader>
          <CardContent>
            {daily.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : daily.isError ? (
              <ErrorState message="Couldn't load analytics." onRetry={() => daily.refetch()} />
            ) : chartData.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">
                No data for this range yet.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="msgsArea" x1="0" y1="0" x2="0" y2="1">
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
                      dataKey="messages"
                      stroke="#7C3AED"
                      strokeWidth={2}
                      fill="url(#msgsArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tokens Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Tokens per day</CardTitle>
          </CardHeader>
          <CardContent>
            {daily.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : daily.isError ? (
              <ErrorState message="Couldn't load analytics." onRetry={() => daily.refetch()} />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="toksArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366F1" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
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
                    />
                    <Area
                      type="monotone"
                      dataKey="tokens"
                      stroke="#6366F1"
                      strokeWidth={2}
                      fill="url(#toksArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cost Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Cost per day</CardTitle>
          </CardHeader>
          <CardContent>
            {daily.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : daily.isError ? (
              <ErrorState message="Couldn't load analytics." onRetry={() => daily.refetch()} />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <defs>
                      <linearGradient id="costBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.4} />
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
                      tickFormatter={(v: number) => `$${v.toFixed(2)}`}
                    />
                    <RTooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 10,
                        fontSize: 12,
                        boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                      }}
                      formatter={(value: number) => [`$${value.toFixed(4)}`, "Cost"]}
                    />
                    <Bar
                      type="monotone"
                      dataKey="cost"
                      fill="url(#costBar)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
