import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiClient } from "@/lib/api-client";
import { money } from "@/lib/erp";
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  DollarSign,
  Factory,
  FileText,
  Package,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

/** Tooltip chrome that matches the card surface (and flips in dark mode). */
const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  boxShadow: "var(--shadow-elegant)",
  color: "var(--card-foreground)",
  fontSize: 12,
} as const;

interface KpiDelta {
  pct: number | null;
  direction: "up" | "down";
  basis: "revenue" | "new_records";
}

interface DashboardOverview {
  kpis: {
    revenueMtd: number;
    currency: string;
    activeProjects: number;
    pendingQuotes: number;
    inProduction: number;
    clients: number;
    lowStock: number;
  };
  deltas: {
    revenueMtd: KpiDelta | null;
    activeProjects: KpiDelta | null;
    pendingQuotes: KpiDelta | null;
    inProduction: KpiDelta | null;
    clients: KpiDelta | null;
  };
  revenueSeries: { month: string; revenue: number }[];
  productionQueue: { stage: string; count: number }[];
  activity: { title: string; body: string | null; category: string; createdAt: string }[];
}

const dashboardQuery = {
  queryKey: ["dashboard", "overview"],
  queryFn: () => apiClient.get<DashboardOverview>("/dashboard/overview"),
  staleTime: 60_000,
};

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({ meta: [{ title: "Dashboard — Tekrem" }] }),
  component: Dashboard,
});

type Tone = "success" | "warning" | "destructive" | "neutral";

interface Kpi {
  label: string;
  value: number;
  icon: typeof DollarSign;
  sub: string;
  tone: Tone;
  money?: boolean;
  delta?: KpiDelta | null;
}

function buildKpis(d: DashboardOverview): Kpi[] {
  const k = d.kpis;
  return [
    {
      label: "Revenue (MTD)",
      value: k.revenueMtd,
      icon: DollarSign,
      sub: "Issued this month",
      tone: "success",
      money: true,
      delta: d.deltas.revenueMtd,
    },
    {
      label: "Active projects",
      value: k.activeProjects,
      icon: Briefcase,
      sub: "In progress",
      tone: "neutral",
      delta: d.deltas.activeProjects,
    },
    {
      label: "Pending quotes",
      value: k.pendingQuotes,
      icon: FileText,
      sub: "Awaiting response",
      tone: k.pendingQuotes > 0 ? "warning" : "neutral",
      delta: d.deltas.pendingQuotes,
    },
    {
      label: "In production",
      value: k.inProduction,
      icon: Factory,
      sub: "Jobs in pipeline",
      tone: "neutral",
      delta: d.deltas.inProduction,
    },
    {
      label: "Clients",
      value: k.clients,
      icon: Users,
      sub: "Active accounts",
      tone: "neutral",
      delta: d.deltas.clients,
    },
    {
      label: "Low-stock SKUs",
      value: k.lowStock,
      icon: Package,
      sub: k.lowStock > 0 ? "Reorder soon" : "All stocked",
      tone: k.lowStock > 0 ? "destructive" : "success",
    },
  ];
}

function useCounter(target: number, ms = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

const toneClass: Record<Tone, string> = {
  success: "text-success",
  destructive: "text-destructive",
  warning: "text-warning",
  neutral: "text-muted-foreground",
};

function DeltaLine({ delta }: { delta: KpiDelta }) {
  const up = delta.direction === "up";
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  const pill = delta.pct === null ? "New" : `${delta.pct > 0 ? "+" : ""}${delta.pct}%`;
  return (
    <div
      className="mt-2.5 flex items-center gap-1.5"
      title={
        delta.basis === "revenue"
          ? "Revenue month-to-date vs the same days last month"
          : "Records created this month vs the same days last month"
      }
    >
      <span
        className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
          up ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
        }`}
      >
        <Arrow className="h-3 w-3 shrink-0" />
        {pill}
      </span>
      <span className="truncate text-[11px] text-muted-foreground">vs last month</span>
    </div>
  );
}

function KpiCard({ k }: { k: Kpi }) {
  const val = useCounter(k.value);
  return (
    <Card className="group relative overflow-hidden rounded-2xl border-border/70 shadow-elegant transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-glow">
      {/* subtle brand accent that intensifies on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-brand-gradient opacity-60 transition-opacity duration-300 group-hover:opacity-100"
      />
      <CardContent className="p-4 md:p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-medium uppercase leading-tight tracking-wide text-muted-foreground md:text-xs">
            {k.label}
          </p>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-all duration-300 group-hover:bg-brand-gradient group-hover:text-white md:h-10 md:w-10">
            <k.icon className="h-4 w-4 md:h-[18px] md:w-[18px]" />
          </span>
        </div>
        <div className="mt-3 font-display text-[26px] font-bold leading-none tabular-nums tracking-tight md:text-4xl">
          {k.money ? money(val) : val.toLocaleString()}
        </div>
        {k.delta ? (
          <DeltaLine delta={k.delta} />
        ) : (
          <div className={`mt-2.5 text-xs font-medium ${toneClass[k.tone]}`}>
            <span className="truncate">{k.sub}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

function Dashboard() {
  const q = useQuery(dashboardQuery);
  const d = q.data;
  const kpis = d ? buildKpis(d) : [];
  const series = d?.revenueSeries ?? [];
  const last = series.at(-1)?.revenue ?? 0;
  const prev = series.at(-2)?.revenue ?? 0;
  const momPct = prev > 0 ? ((last - prev) / prev) * 100 : null;
  const momUp = (momPct ?? 0) >= 0;

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="overflow-hidden rounded-2xl bg-hero p-5 shadow-elegant ring-1 ring-border/60 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
              <span className="text-gradient-brand">Dashboard</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Live snapshot of today's studio and production floor.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            Live
          </span>
        </div>
      </div>

      {/* KPI grid — capped at 3 per row so the tiles breathe */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {q.isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="h-[132px] animate-pulse rounded-2xl md:h-[148px]" />
            ))
          : kpis.map((k) => <KpiCard key={k.label} k={k} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl shadow-elegant lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="font-display">Revenue trend</CardTitle>
                <p className="text-xs text-muted-foreground">Last 7 months (ZMW)</p>
              </div>
              {momPct !== null && (
                <Badge
                  className={`gap-1 ${
                    momUp
                      ? "bg-success/10 text-success hover:bg-success/15"
                      : "bg-destructive/10 text-destructive hover:bg-destructive/15"
                  }`}
                  variant="secondary"
                >
                  {momUp ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {momUp ? "+" : ""}
                  {momPct.toFixed(1)}%
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-56 md:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="month"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
                  />
                  <Tooltip
                    cursor={{ stroke: "var(--border)" }}
                    formatter={(v: number) => [money(v), "Revenue"]}
                    contentStyle={tooltipStyle}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    fill="url(#revFill)"
                    dot={{ r: 3, fill: "var(--chart-1)" }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-elegant">
          <CardHeader>
            <CardTitle className="font-display">Production queue</CardTitle>
            <p className="text-xs text-muted-foreground">Jobs by stage</p>
          </CardHeader>
          <CardContent>
            <div className="h-56 md:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={d?.productionQueue ?? []}
                  margin={{ top: 4, right: 8, bottom: 0, left: -16 }}
                >
                  <defs>
                    <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-3)" />
                      <stop offset="100%" stopColor="var(--chart-1)" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="stage"
                    stroke="var(--muted-foreground)"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="url(#barFill)" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl shadow-elegant">
        <CardHeader>
          <CardTitle className="font-display">Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {(d?.activity.length ?? 0) === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">
              {q.isLoading ? "Loading…" : "No recent activity."}
            </p>
          ) : (
            <ul className="-mx-2 space-y-0.5">
              {d!.activity.map((a, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60"
                >
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-gradient" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <span className="min-w-0 text-sm">
                      <span className="font-medium text-foreground">{a.title}</span>{" "}
                      {a.body && <span className="text-muted-foreground">{a.body}</span>}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">
                      {timeAgo(a.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
