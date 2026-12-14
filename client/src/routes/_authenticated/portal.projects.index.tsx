import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/data-page";
import {
  FilterChips,
  PortalEmpty,
  PortalListSkeleton,
  ProgressBar,
} from "@/components/erp/portal-kit";
import { isOpenProject, portalProjectsQuery } from "@/features/portal";
import { humanize, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/projects/")({
  component: PortalProjects,
});

function PortalProjects() {
  const projects = useQuery(portalProjectsQuery);
  const all = projects.data?.data ?? [];
  const [filter, setFilter] = useState("all");

  const rows = all.filter((p) => {
    if (filter === "active") return isOpenProject(p);
    if (filter === "done") return !isOpenProject(p);
    return true;
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Projects</h1>
        <p className="text-sm text-muted-foreground">Everything we're building for you.</p>
      </div>

      <FilterChips
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: all.length },
          { value: "active", label: "Active", count: all.filter(isOpenProject).length },
          { value: "done", label: "Finished" },
        ]}
      />

      {projects.isLoading && <PortalListSkeleton />}

      {!projects.isLoading && rows.length === 0 && (
        <Card>
          <CardContent className="p-6">
            <PortalEmpty>No projects yet. We'll post them here as work begins.</PortalEmpty>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {rows.map((p) => (
          <Link key={p.id} to="/portal/projects/$id" params={{ id: p.id }} className="block">
            <Card className="transition hover:border-primary/40">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    {p.projectType && (
                      <p className="text-xs text-muted-foreground">{humanize(p.projectType)}</p>
                    )}
                  </div>
                  <StatusBadge value={p.status} />
                </div>

                {p.description && (
                  <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span>{Math.round(p.progress ?? 0)}%</span>
                  </div>
                  <ProgressBar value={p.progress ?? 0} />
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                  <span>Started {shortDate(p.startDate)}</span>
                  <span>Due {shortDate(p.dueDate)}</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
