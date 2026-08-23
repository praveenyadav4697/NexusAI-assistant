"use client";
import { useQuery } from "@tanstack/react-query";
import { Coins, MessageSquare, Receipt, TrendingUp, BarChart3 } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { Skeleton, ErrorState } from "@/components/ui/feedback";
import { usageApi } from "@/lib/endpoints";

export default function UsagePage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["usage-summary"],
    queryFn: () => usageApi.summary("30d"),
  });

  return (
    <>
      <TopBar title="Usage" subtitle="Token and cost summary for this period." />
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
        {/* KPI Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : isError ? (
          <ErrorState message="Couldn't load usage." onRetry={() => refetch()} />
        ) : data ? (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Stat
              label="Messages"
              value={data.total_messages.toLocaleString()}
              icon={MessageSquare}
            />
            <Stat
              label="Tokens"
              value={(data.total_tokens_in + data.total_tokens_out).toLocaleString()}
              icon={Coins}
              hint={`in ${data.total_tokens_in.toLocaleString()} · out ${data.total_tokens_out.toLocaleString()}`}
            />
            <Stat
              label="Cost"
              value={`$${data.total_cost_usd.toFixed(2)}`}
              icon={Receipt}
              hint={`period: ${data.period}`}
            />
          </section>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Usage Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : data ? (
                <>
                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <span className="text-sm text-muted-foreground">Input tokens</span>
                    <Badge tone="primary">{data.total_tokens_in.toLocaleString()}</Badge>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <span className="text-sm text-muted-foreground">Output tokens</span>
                    <Badge tone="primary">{data.total_tokens_out.toLocaleString()}</Badge>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">Total cost</span>
                    <Badge tone="success">${data.total_cost_usd.toFixed(4)}</Badge>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>About this period</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Usage is computed from the last 30 days. For longer trends and
                visualizations, head to the{" "}
                <a href="/analytics" className="text-primary hover:underline">
                  Analytics page
                </a>
                .
              </p>
              <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/10">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">Tip</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Use the web search toggle in chat to ground responses in current
                  information — it uses more tokens but produces more accurate results.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
