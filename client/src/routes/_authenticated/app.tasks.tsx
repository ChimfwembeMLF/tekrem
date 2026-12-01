import { createFileRoute } from "@tanstack/react-router";
import { CheckSquare } from "lucide-react";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { shortDate, PRIORITIES } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/tasks")({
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
        { name: "title", label: "Task title", required: true },
        { name: "projectId", label: "Project", ref: { resource: "projects", label: "name" } },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["todo", "in_progress", "blocked", "review", "done"],
        },
        { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
        { name: "dueDate", label: "Due date", type: "date" },
        { name: "estimatedHours", label: "Estimated hours", type: "number" },
        { name: "loggedHours", label: "Logged hours", type: "number" },
        { name: "description", label: "Description", type: "textarea", full: true },
      ]}
      defaults={() => ({ status: "todo", priority: "medium" })}
    />
  );
}
