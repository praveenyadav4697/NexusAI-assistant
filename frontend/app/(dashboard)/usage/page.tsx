"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Zap, DollarSign, MessageSquare, Clock } from "lucide-react";
import { usageApi } from "@/lib/api";
import type { UsageSummary } from "@/types";

const PERIODS = ["day", "week", "month"] as const;

export default function UsagePage() {
  const [period, setPeriod] = useState<typeof PERIODS[number]>("month");

  const { data: usage, isLoading } = useQuery<UsageSummary>({
    queryKey: ["usage", period],
    queryFn: () => usageApi.summary(period).then((r) => r.data),
  });

  const stats = [
    {
      label: "Total Messages",
      value: usage?.total_messages ?? 0,
      icon: MessageSquare,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "Tokens In",
      value: (usage?.total_tokens_in ?? 0).toLocaleString(),
      icon: Zap,
      color: "text-yellow-400",
      bg: "bg-yellow-500/10",
    },
    {
      label: "Tokens Out",
      value: (usage?.total_tokens_out ?? 0).toLocaleString(),
      icon: Zap,
      color: "text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: "Est. Cost",
      value: `$${(usage?.total_cost_usd ?? 0).toFixed(4)}`,
      icon: DollarSign,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-3xl mx-auto w-full">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold">Usage</h1>
          </div>
          {/* Period selector */}
          <div className="flex rounded-lg border border-border overflow-hidden">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-1.5 text-sm capitalize transition ${
                  period === p
                    ? "bg-primary text-white"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <p className="text-muted-foreground text-sm mt-1">
          Your API usage for the last {period}.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 mb-8">
            {stats.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="bg-card border border-border rounded-xl p-5">
                <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center mb-3`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* Cost breakdown */}
          <div className="bg-card border border-border rounded-xl p-5 mb-4">
            <h2 className="font-semibold mb-4">Cost Breakdown</h2>
            <div className="space-y-3">
              <CostRow label="Input tokens" tokens={usage?.total_tokens_in ?? 0} rate={0.000005} />
              <CostRow label="Output tokens" tokens={usage?.total_tokens_out ?? 0} rate={0.000015} />
            </div>
            <div className="border-t border-border mt-3 pt-3 flex justify-between text-sm font-semibold">
              <span>Total</span>
              <span>${(usage?.total_cost_usd ?? 0).toFixed(4)}</span>
            </div>
          </div>

          {/* Efficiency tips */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-primary mb-2">💡 Tips to reduce usage</h3>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Disable web search when it's not needed</li>
              <li>• Keep conversations focused and concise</li>
              <li>• Use the Free plan for exploratory questions</li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

function CostRow({ label, tokens, rate }: { label: string; tokens: number; rate: number }) {
  const cost = (tokens * rate).toFixed(5);
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <div className="flex items-center gap-4">
        <span className="text-muted-foreground">{tokens.toLocaleString()} tokens</span>
        <span className="font-medium w-20 text-right">${cost}</span>
      </div>
    </div>
  );
}
