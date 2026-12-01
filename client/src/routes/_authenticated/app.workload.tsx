import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gauge } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listRecords } from "@/features/records";

const WEEKLY_CAPACITY = 40;
const OPEN_STATUSES = ["backlog", "todo", "in_progress", "blocked", "review"];

export const Route = createFileRoute("/_authenticated/app/workload")({
  head: () => ({
    meta: [
      { title: "Workload — Tekrem" },
      {
        name: "description",
        content: "Open work and hours per team member against weekly capacity.",
      },
    ],
  }),
  component: WorkloadPage,
});

function WorkloadPage() {
  const q = useQuery({
    queryKey: ["workload"],
    queryFn: async () => {
      const since = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      const [people, tasks, timesheets] = await Promise.all([
        listRecords("users", { take: 1000 }),
        listRecords("tasks", {
          status: { in: OPEN_STATUSES },
          fields: ["assigneeId", "status", "estimatedHours", "storyPoints", "dueDate"],
          take: 1000,
        }),
        // timesheets arrive in US3; tolerate the endpoint being absent until then.
        listRecords("timesheets", {
          workDate: { gte: since },
          fields: ["userId", "hours"],
          take: 1000,
        }).catch(() => ({ data: [] as any[] })),
      ]);
      const today = new Date().toISOString().slice(0, 10);
      return people.data.map((u: any) => {
        const mine = tasks.data.filter((x: any) => x.assigneeId === u.id);
        return {
          ...u,
          open: mine.length,
          overdue: mine.filter((x: any) => x.dueDate && x.dueDate < today).length,
          blocked: mine.filter((x: any) => x.status === "blocked").length,
          estimate: mine.reduce((s: number, x: any) => s + Number(x.estimatedHours ?? 0), 0),
          points: mine.reduce((s: number, x: any) => s + Number(x.storyPoints ?? 0), 0),
          logged: timesheets.data
            .filter((x: any) => x.userId === u.id)
            .reduce((s: number, x: any) => s + Number(x.hours), 0),
        };
      });
    },
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight">
          <Gauge className="h-6 w-6 text-primary" />
          Workload
        </h1>
        <p className="text-sm text-muted-foreground">
          Open cards per person and hours logged in the last 7 days against a {WEEKLY_CAPACITY}h
          week.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Person</TableHead>
                <TableHead className="text-right">Open</TableHead>
                <TableHead className="text-right">Overdue</TableHead>
                <TableHead className="text-right">Blocked</TableHead>
                <TableHead className="text-right">Points</TableHead>
                <TableHead className="text-right">Est. hours left</TableHead>
                <TableHead className="w-56">Last 7 days</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(q.data ?? []).map((u: any) => {
                const pct = Math.round((u.logged / WEEKLY_CAPACITY) * 100);
                return (
                  <TableRow key={u.id}>
                    <TableCell>
                      <p className="font-medium">{u.fullName ?? "Unnamed"}</p>
                      <p className="text-xs text-muted-foreground">{u.jobTitle}</p>
                    </TableCell>
                    <TableCell className="text-right">{u.open}</TableCell>
                    <TableCell
                      className={`text-right ${u.overdue ? "font-semibold text-destructive" : ""}`}
                    >
                      {u.overdue}
                    </TableCell>
                    <TableCell className="text-right">{u.blocked}</TableCell>
                    <TableCell className="text-right">{u.points}</TableCell>
                    <TableCell className="text-right">{u.estimate}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(pct, 100)} className="h-1.5 flex-1" />
                        <span
                          className={`font-mono text-xs ${pct > 100 ? "text-destructive" : "text-muted-foreground"}`}
                        >
                          {u.logged.toFixed(1)}h
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {q.data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                    No team members yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="space-y-3 p-4 md:hidden">
            {(q.data ?? []).map((u: any) => {
              const pct = Math.round((u.logged / WEEKLY_CAPACITY) * 100);
              return (
                <div key={u.id} className="rounded-xl border border-border p-4">
                  <p className="font-medium">{u.fullName ?? "Unnamed"}</p>
                  {u.jobTitle && <p className="text-xs text-muted-foreground">{u.jobTitle}</p>}
                  <div className="mt-3 flex items-center gap-2">
                    <Progress value={Math.min(pct, 100)} className="h-1.5 flex-1" />
                    <span
                      className={`font-mono text-xs ${pct > 100 ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {u.logged.toFixed(1)}h / {WEEKLY_CAPACITY}h
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                    <div>
                      <dt className="text-muted-foreground">Open</dt>
                      <dd className="text-sm font-medium">{u.open}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Overdue</dt>
                      <dd className={`text-sm font-medium ${u.overdue ? "text-destructive" : ""}`}>
                        {u.overdue}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Blocked</dt>
                      <dd className="text-sm font-medium">{u.blocked}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Pts</dt>
                      <dd className="text-sm font-medium">{u.points}</dd>
                    </div>
                  </dl>
                </div>
              );
            })}
            {q.data?.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">No team members yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
