import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckSquare, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { shortDate, PRIORITIES } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/tasks/")({
  head: () => ({
    meta: [
      { title: "Tasks — Tekrem" },
      { name: "description", content: "Assign and track studio and production tasks." },
    ],
  }),
  component: TasksPage,
});

function TasksPage() {
  return (
    <DataPage
      resource="tasks"
      title="Tasks"
      description="Work items across all active projects."
      icon={CheckSquare}
      searchKeys={["title", "description"]}
      columns={[
        {
          key: "title",
          label: "Task",
          render: (r) => <span className="font-medium">{r.title}</span>,
        },
        {
          key: "projectId",
          label: "Project",
          render: (r, l) => refName(l, "projects", r.projectId, "name"),
        },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
        { key: "priority", label: "Priority", render: (r) => <StatusBadge value={r.priority} /> },
        { key: "dueDate", label: "Due", render: (r) => shortDate(r.dueDate) },
        {
          key: "estimatedHours",
          label: "Est. hrs",
          align: "right",
          render: (r) => r.estimatedHours ?? "—",
        },
        { key: "loggedHours", label: "Logged", align: "right", render: (r) => r.loggedHours ?? 0 },
      ]}
      fields={[
        { name: "title", label: "Task title", required: true, section: "Task" },
        {
          name: "projectId",
          label: "Project",
          ref: { resource: "projects", label: "name" },
          section: "Task",
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["todo", "in_progress", "blocked", "review", "done"],
          section: "Task",
        },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          options: PRIORITIES,
          section: "Task",
        },
        { name: "dueDate", label: "Due date", type: "date", section: "Schedule" },
        { name: "estimatedHours", label: "Estimated hours", type: "number", section: "Schedule" },
        { name: "loggedHours", label: "Logged hours", type: "number", section: "Schedule" },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          full: true,
          section: "Details",
        },
      ]}
      defaults={() => ({ status: "todo", priority: "medium" })}
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/tasks/$id" params={{ id: row.id }}>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
