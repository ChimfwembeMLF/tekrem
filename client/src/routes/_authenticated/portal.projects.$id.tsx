import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/data-page";
import {
  PortalBack,
  PortalKV,
  PortalLoader,
  ProgressBar,
} from "@/components/erp/portal-kit";
import { portalProjectDetailQuery } from "@/features/portal";
import { humanize, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/projects/$id")({
  component: PortalProjectDetail,
});

function PortalProjectDetail() {
  const { id } = Route.useParams();
  const detail = useQuery(portalProjectDetailQuery(id));

  if (detail.isLoading) return <PortalLoader />;
  if (detail.isError || !detail.data) {
    return (
      <div className="space-y-4">
        <PortalBack to="/portal/projects">Projects</PortalBack>
        <p className="py-16 text-center text-sm text-muted-foreground">
          We couldn't find that project.
        </p>
      </div>
    );
  }

  const { project: p, phases, milestones } = detail.data;

  return (
    <div className="space-y-6">
      <PortalBack to="/portal/projects">Projects</PortalBack>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{p.name}</h1>
          {p.projectType && (
            <p className="text-sm text-muted-foreground">{humanize(p.projectType)}</p>
          )}
        </div>
        <StatusBadge value={p.status} />
      </div>

      {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}

      <Card>
        <CardContent className="space-y-3 pt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">{Math.round(p.progress ?? 0)}%</span>
          </div>
          <ProgressBar value={p.progress ?? 0} />
          <PortalKV
            rows={[
              ["Started", shortDate(p.startDate)],
              ["Due", shortDate(p.dueDate)],
              ["Contract value", p.contractValue != null ? money(p.contractValue) : "—"],
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Phases</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/60 p-0">
          {phases.length === 0 && (
            <p className="px-6 py-6 text-center text-sm text-muted-foreground">
              No phases shared yet.
            </p>
          )}
          {phases.map((ph) => (
            <div key={ph.id} className="flex items-center justify-between gap-3 px-6 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{ph.name}</p>
                <p className="text-xs text-muted-foreground">
                  {shortDate(ph.startDate)} – {shortDate(ph.endDate)}
                </p>
              </div>
              <StatusBadge value={ph.status} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Milestones</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/60 p-0">
          {milestones.length === 0 && (
            <p className="px-6 py-6 text-center text-sm text-muted-foreground">
              No milestones shared yet.
            </p>
          )}
          {milestones.map((m) => (
            <div key={m.id} className="flex items-center gap-3 px-6 py-3">
              {m.completed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
              <p className={`flex-1 text-sm ${m.completed ? "text-muted-foreground line-through" : ""}`}>
                {m.title}
              </p>
              <span className="shrink-0 text-xs text-muted-foreground">{shortDate(m.dueDate)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
