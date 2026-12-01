import { createFileRoute } from "@tanstack/react-router";
import { Factory } from "lucide-react";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { docNumber, shortDate, PRIORITIES } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/production")({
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
        { name: "title", label: "Job title", required: true },
        { name: "jobNumber", label: "Job number", required: true },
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
        },
        { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
        { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" } },
        { name: "projectId", label: "Project", ref: { resource: "projects", label: "name" } },
        { name: "machineId", label: "Machine", ref: { resource: "machines", label: "name" } },
        { name: "quantity", label: "Quantity", type: "number" },
        { name: "substrate", label: "Substrate" },
        { name: "finishing", label: "Finishing" },
        { name: "scheduledStart", label: "Scheduled start", type: "date" },
        { name: "scheduledEnd", label: "Scheduled end", type: "date" },
        { name: "notes", label: "Notes", type: "textarea", full: true },
      ]}
      defaults={() => ({
        status: "queued",
        priority: "medium",
        jobNumber: docNumber("JOB"),
        quantity: 1,
      })}
    />
  );
}
