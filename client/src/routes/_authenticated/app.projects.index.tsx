import { createFileRoute, Link } from "@tanstack/react-router";
import { FolderKanban, ArrowRight } from "lucide-react";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { money, shortDate, PRIORITIES, PROJECT_TYPES, humanize } from "@/lib/erp";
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
        { name: "name", label: "Project name", required: true, section: "Overview" },
        {
          name: "projectType",
          label: "Service type",
          type: "select",
          options: PROJECT_TYPES,
          section: "Overview",
        },
        {
          name: "clientId",
          label: "Client",
          ref: { resource: "clients", label: "name" },
          section: "Overview",
        },
        {
          name: "quoteId",
          label: "Source quote",
          ref: { resource: "quotes", label: "quoteNumber" },
          section: "Overview",
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["planning", "in_progress", "on_hold", "review", "completed", "cancelled"],
          section: "Status",
        },
        {
          name: "health",
          label: "Health",
          type: "select",
          options: ["on_track", "at_risk", "off_track"],
          section: "Status",
        },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          options: PRIORITIES,
          section: "Status",
        },
        { name: "progress", label: "Progress (%)", type: "number", section: "Status" },
        { name: "startDate", label: "Start date", type: "date", section: "Schedule" },
        { name: "dueDate", label: "Target date", type: "date", section: "Schedule" },
        { name: "plannedHours", label: "Planned hours", type: "number", section: "Schedule" },
        { name: "contractValue", label: "Contract value", type: "number", section: "Commercials" },
        { name: "budget", label: "Internal cost budget", type: "number", section: "Commercials" },
        {
          name: "repoUrl",
          label: "GitHub repository",
          section: "Links",
          hint: "e.g. https://github.com/org/repo — used to ground AI-assisted documentation.",
        },
        { name: "stagingUrl", label: "Staging link", section: "Links" },
        { name: "productionUrl", label: "Live link", section: "Links" },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          full: true,
          section: "Description",
        },
      ]}
      defaults={() => ({
        status: "planning",
        priority: "medium",
        health: "on_track",
        projectType: "software",
        progress: 0,
      })}
    />
  );
}
