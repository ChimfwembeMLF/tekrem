import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowUpRight,
  Briefcase,
  DollarSign,
  Factory,
  FileText,
  Package,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({ meta: [{ title: "Dashboard — Tekrem" }] }),
  component: Dashboard,
});

const kpis = [
  {
    label: "Revenue (MTD)",
    value: 420180,
    prefix: "K",
    icon: DollarSign,
    delta: "+12.4%",
    tone: "success" as const,
  },
  { label: "Active projects", value: 27, icon: Briefcase, delta: "+3", tone: "success" as const },
  {
    label: "Pending quotes",
    value: 14,
    icon: FileText,
    delta: "8 to review",
    tone: "warning" as const,
  },
  { label: "In production", value: 19, icon: Factory, delta: "Live", tone: "success" as const },
  { label: "Clients", value: 184, icon: Users, delta: "+6 this wk", tone: "success" as const },
  {
    label: "Low-stock SKUs",
    value: 8,
    icon: Package,
    delta: "Action needed",
    tone: "destructive" as const,
  },
];

const revenueSeries = [
  { m: "Jan", rev: 240 },
  { m: "Feb", rev: 285 },
  { m: "Mar", rev: 310 },
  { m: "Apr", rev: 298 },
  { m: "May", rev: 342 },
  { m: "Jun", rev: 388 },
  { m: "Jul", rev: 420 },
];

const productionQueue = [
  { stage: "Received", n: 8 },
  { stage: "Design", n: 5 },
  { stage: "Approval", n: 3 },
  { stage: "Production", n: 6 },
  { stage: "QC", n: 2 },
  { stage: "Dispatch", n: 4 },
];

const activity = [
  { who: "Nkole M.", what: "approved artwork for DBZ Bank banners", when: "2m ago" },
  { who: "Chanda K.", what: "created quotation QT-1042 (K18,400)", when: "18m ago" },
  { who: "Studio", what: "finished production job JB-0871", when: "1h ago" },
  { who: "Mulenga T.", what: "logged 500 sheets of A3 gloss consumed", when: "2h ago" },
];

function useCounter(target: number, ms = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

function KpiCard({ k }: { k: (typeof kpis)[number] }) {
  const val = useCounter(k.value);
  const toneCls =
    k.tone === "success"
      ? "text-success"
      : k.tone === "destructive"
        ? "text-destructive"
        : "text-warning";
  return (
    <Card className="group relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-glow">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-1.5 md:p-6 md:pb-2">
        <CardTitle className="text-[11px] font-medium leading-tight text-muted-foreground md:text-xs">
          {k.label}
        </CardTitle>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-brand-gradient group-hover:text-white md:h-9 md:w-9">
          <k.icon className="h-4 w-4" />
        </span>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0 md:px-6 md:pb-6">
        <div className="font-display text-2xl font-bold tabular-nums tracking-tight md:text-3xl">
          {k.prefix}
          {val.toLocaleString()}
        </div>
        <div className={`mt-1 flex items-center gap-1 text-xs font-medium ${toneCls}`}>
          <ArrowUpRight className="h-3 w-3 shrink-0" />
          <span className="truncate">{k.delta}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function Dashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Live snapshot of today's studio and production floor.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <KpiCard key={k.label} k={k} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="font-display">Revenue trend</CardTitle>
                <p className="text-xs text-muted-foreground">Last 7 months (thousands ZMW)</p>
              </div>
              <Badge className="gap-1">
                <TrendingUp className="h-3 w-3" />
                +12.4%
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-56 md:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueSeries} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "oklch(0.12 0 0)",
                      border: "1px solid oklch(0.22 0 0)",
                      borderRadius: 8,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rev"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display">Production queue</CardTitle>
            <p className="text-xs text-muted-foreground">Jobs by stage</p>
          </CardHeader>
          <CardContent>
            <div className="h-56 md:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productionQueue} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="stage" stroke="var(--muted-foreground)" fontSize={10} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "oklch(0.12 0 0)",
                      border: "1px solid oklch(0.22 0 0)",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="n" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display">Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60">
            {activity.map((a, i) => (
              <li
                key={i}
                className="flex flex-col gap-0.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <span className="min-w-0">
                  <span className="font-medium text-primary">{a.who}</span>{" "}
                  <span className="text-muted-foreground">{a.what}</span>
                </span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{a.when}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
