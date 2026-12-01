import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listRecords } from "@/features/records";
import { humanize, money } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Tekrem" },
      { name: "description", content: "Delivery, revenue, time and support performance." },
    ],
  }),
  component: ReportsPage,
});

function ReportsPage() {
  const q = useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      const [p, inv, ts, tk, t] = await Promise.all([
        listRecords("projects", {
          fields: ["id", "projectType", "status", "health", "dueDate", "contractValue"],
          take: 1000,
        }),
        listRecords("invoices", {
          fields: ["projectId", "total", "amountPaid", "status"],
          take: 1000,
        }),
        // timesheets land in US3; tolerate the endpoint being absent until then.
        listRecords("timesheets", { fields: ["hours", "billable"], take: 1000 }).catch(() => ({
          data: [] as any[],
        })),
        listRecords("support-tickets", {
          fields: ["status", "slaDueAt", "resolvedAt"],
          take: 1000,
        }),
        listRecords("tasks", { fields: ["status"], take: 1000 }),
      ]);
      const projects = p.data as any[];
      const typeOf = new Map(projects.map((x: any) => [x.id, x.projectType]));
      const rev: Record<string, number> = {};
      (inv.data as any[])
        .filter((i: any) => !["void", "draft"].includes(i.status))
        .forEach((i: any) => {
          const k = humanize((typeOf.get(i.projectId) as string) ?? "unassigned");
          rev[k] = (rev[k] ?? 0) + Number(i.total);
        });
      const hrs = ts.data as any[];
      const total = hrs.reduce((s: number, x: any) => s + Number(x.hours), 0);
      const bill = hrs
        .filter((x: any) => x.billable)
        .reduce((s: number, x: any) => s + Number(x.hours), 0);
      const tickets = tk.data as any[];
      const closed = tickets.filter((x: any) => x.resolvedAt);
      const met = closed.filter((x: any) => !x.slaDueAt || x.resolvedAt <= x.slaDueAt).length;
      const health: Record<string, number> = {};
      projects
        .filter((x: any) => !["completed", "cancelled"].includes(x.status))
        .forEach((x: any) => (health[humanize(x.health)] = (health[humanize(x.health)] ?? 0) + 1));
      const cards: Record<string, number> = {};
      (t.data as any[]).forEach(
        (x: any) => (cards[humanize(x.status)] = (cards[humanize(x.status)] ?? 0) + 1),
      );
      return {
        revenue: Object.entries(rev).map(([name, value]) => ({ name, value })),
        health: Object.entries(health).map(([name, value]) => ({ name, value })),
        cards: Object.entries(cards).map(([name, value]) => ({ name, value })),
        utilisation: total ? Math.round((bill / total) * 100) : 0,
        totalHours: total,
        sla: closed.length ? Math.round((met / closed.length) * 100) : null,
        openTickets: tickets.length - closed.length,
        activeProjects: projects.filter((x: any) => !["completed", "cancelled"].includes(x.status))
          .length,
        pipeline: projects.reduce((s: number, x: any) => s + Number(x.contractValue ?? 0), 0),
      };
    },
  });
  const d = q.data;
  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight">
        <BarChart3 className="h-6 w-6 text-primary" />
        Reports
      </h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Active projects" value={d?.activeProjects ?? "—"} />
        <Kpi label="Contract value (all projects)" value={d ? money(d.pipeline) : "—"} />
        <Kpi
          label="Billable share of hours"
          value={d ? `${d.utilisation}%` : "—"}
          sub={d ? `${d.totalHours.toFixed(1)} h logged` : ""}
        />
        <Kpi
          label="Support deadlines met"
          value={d?.sla == null ? "—" : `${d.sla}%`}
          sub={d ? `${d.openTickets} open tickets` : ""}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard title="Revenue by service line" data={d?.revenue ?? []} money />
        <ChartCard title="Open projects by health" data={d?.health ?? []} />
        <ChartCard title="Cards by status" data={d?.cards ?? []} />
      </div>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold">{value}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  data,
  money: isMoney,
}: {
  title: string;
  data: { name: string; value: number }[];
  money?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="h-64">
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No data yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => (isMoney ? money(v) : v)} />
              <Bar dataKey="value" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
