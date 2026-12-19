import { createFileRoute, Link } from "@tanstack/react-router";
import { Factory, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { shortDate, PRIORITIES } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/production/")({
  head: () => ({
    meta: [
      { title: "Production Jobs — Tekrem" },
      { name: "description", content: "Schedule and track jobs through the print floor." },
    ],
  }),
  component: ProductionPage,
});

function ProductionPage() {
  return (
    <DataPage
      resource="production-jobs"
      title="Production jobs"
      description="The shop-floor queue from prepress to dispatch."
      icon={Factory}
      searchKeys={["jobNumber", "title", "substrate"]}
      columns={[
        {
          key: "jobNumber",
          label: "Job",
          render: (r) => <span className="font-mono text-xs">{r.jobNumber}</span>,
        },
        {
          key: "title",
          label: "Title",
          render: (r) => <span className="font-medium">{r.title}</span>,
        },
        {
          key: "clientId",
          label: "Client",
          render: (r, l) => refName(l, "clients", r.clientId, "name"),
        },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
        { key: "priority", label: "Priority", render: (r) => <StatusBadge value={r.priority} /> },
        { key: "quantity", label: "Qty", align: "right" },
        {
          key: "machineId",
          label: "Machine",
          render: (r, l) => refName(l, "machines", r.machineId, "name"),
        },
        {
          key: "scheduledStart",
          label: "Scheduled",
          align: "right",
          render: (r) => shortDate(r.scheduledStart),
        },
      ]}
      fields={[
        { name: "title", label: "Job title", required: true, section: "Job" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: [
            "queued",
            "prepress",
            "printing",
            "finishing",
            "quality_check",
            "completed",
            "cancelled",
          ],
          section: "Job",
        },
        { name: "priority", label: "Priority", type: "select", options: PRIORITIES, section: "Job" },
        { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" }, section: "Links" },
        { name: "projectId", label: "Project", ref: { resource: "projects", label: "name" }, section: "Links" },
        { name: "machineId", label: "Machine", ref: { resource: "machines", label: "name" }, section: "Links" },
        { name: "quantity", label: "Quantity", type: "number", section: "Specification" },
        { name: "substrate", label: "Substrate", section: "Specification" },
        { name: "finishing", label: "Finishing", section: "Specification" },
        { name: "scheduledStart", label: "Scheduled start", type: "date", section: "Schedule" },
        { name: "scheduledEnd", label: "Scheduled end", type: "date", section: "Schedule" },
        { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
      ]}
      defaults={() => ({
        status: "queued",
        priority: "medium",
        quantity: 1,
      })}
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/production/$id" params={{ id: row.id }}>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
