import { createFileRoute, Link } from "@tanstack/react-router";
import { FolderKanban, ArrowRight } from "lucide-react";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { money, shortDate, PRIORITIES, PROJECT_TYPES, docNumber, humanize } from "@/lib/erp";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/app/projects/")({
  head: () => ({
    meta: [
      { title: "Projects — Tekrem" },
      {
        name: "description",
        content: "Project portfolio across software, infrastructure, security, creative and print.",
      },
    ],
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  return (
    <DataPage
      resource="projects"
      title="Projects"
      description="Every engagement across Tekrem's service lines."
      icon={FolderKanban}
      searchKeys={["name", "code", "projectType"]}
      columns={[
        {
          key: "code",
          label: "Code",
          render: (r) => (
            <Link
              to="/app/projects/$id"
              params={{ id: r.id }}
              className="font-mono text-xs text-primary hover:underline"
            >
              {r.code}
            </Link>
          ),
        },
        {
          key: "name",
          label: "Project",
          render: (r) => <span className="font-medium">{r.name}</span>,
        },
        {
          key: "projectType",
          label: "Type",
          render: (r) => <span className="text-xs">{humanize(r.projectType)}</span>,
        },
        {
          key: "clientId",
          label: "Client",
          render: (r, l) => refName(l, "clients", r.clientId, "name"),
        },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
        { key: "health", label: "Health", render: (r) => <StatusBadge value={r.health} /> },
        {
          key: "progress",
          label: "Progress",
          render: (r) => (
            <div className="flex items-center gap-2">
              <Progress value={r.progress ?? 0} className="h-1.5 w-16" />
              <span className="font-mono text-xs text-muted-foreground">{r.progress ?? 0}%</span>
            </div>
          ),
        },
        { key: "dueDate", label: "Due", render: (r) => shortDate(r.dueDate) },
        {
          key: "contractValue",
          label: "Value",
          align: "right",
          render: (r) => money(r.contractValue ?? r.budget),
        },
      ]}
      actions={(r) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/projects/$id" params={{ id: r.id }}>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
      fields={[
        { name: "name", label: "Project name", required: true },
        { name: "code", label: "Project code", required: true },
        { name: "projectType", label: "Service type", type: "select", options: PROJECT_TYPES },
        { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" } },
        {
          name: "quoteId",
          label: "Source quote",
          ref: { resource: "quotes", label: "quoteNumber" },
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["planning", "in_progress", "on_hold", "review", "completed", "cancelled"],
        },
        {
          name: "health",
          label: "Health",
          type: "select",
          options: ["on_track", "at_risk", "off_track"],
        },
        { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
        { name: "startDate", label: "Start date", type: "date" },
        { name: "dueDate", label: "Target date", type: "date" },
        { name: "contractValue", label: "Contract value", type: "number" },
        { name: "budget", label: "Internal cost budget", type: "number" },
        { name: "plannedHours", label: "Planned hours", type: "number" },
        { name: "progress", label: "Progress (%)", type: "number" },
        { name: "repoUrl", label: "Repository link" },
        { name: "stagingUrl", label: "Staging link" },
        { name: "productionUrl", label: "Live link" },
        { name: "description", label: "Description", type: "textarea", full: true },
      ]}
      defaults={() => ({
        status: "planning",
        priority: "medium",
        health: "on_track",
        projectType: "software",
        code: docNumber("PRJ"),
        progress: 0,
      })}
    />
  );
}
