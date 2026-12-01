import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy } from "lucide-react";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { PRIORITIES, docNumber } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/support")({
  head: () => ({
    meta: [
      { title: "Support tickets — Tekrem" },
      {
        name: "description",
        content: "Managed support requests with response deadlines and escalation.",
      },
    ],
  }),
  component: SupportPage,
});

function SlaCell({ due, status }: { due: string | null; status: string }) {
  if (!due) return <span className="text-muted-foreground">—</span>;
  if (status === "resolved" || status === "closed")
    return <span className="text-xs text-muted-foreground">Met / closed</span>;
  const mins = Math.round((new Date(due).getTime() - Date.now()) / 60000);
  const late = mins < 0;
  const abs = Math.abs(mins);
  const label =
    abs >= 1440 ? `${Math.round(abs / 1440)}d` : abs >= 60 ? `${Math.round(abs / 60)}h` : `${abs}m`;
  return (
    <span
      className={`font-mono text-xs ${late ? "font-semibold text-destructive" : mins < 120 ? "text-amber-600" : "text-muted-foreground"}`}
    >
      {late ? `Breached ${label} ago` : `${label} left`}
    </span>
  );
}

function SupportPage() {
  return (
    <DataPage
      resource="support-tickets"
      title="Support tickets"
      description="Response deadlines are set automatically: urgent 4h, high 8h, medium 24h, low 72h."
      icon={LifeBuoy}
      searchKeys={["ticketNumber", "subject", "category"]}
      columns={[
        {
          key: "ticketNumber",
          label: "Ticket",
          render: (r) => <span className="font-mono text-xs">{r.ticketNumber}</span>,
        },
        {
          key: "subject",
          label: "Subject",
          render: (r) => <span className="font-medium">{r.subject}</span>,
        },
        {
          key: "clientId",
          label: "Client",
          render: (r, l) => refName(l, "clients", r.clientId, "name"),
        },
        { key: "priority", label: "Priority", render: (r) => <StatusBadge value={r.priority} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
        {
          key: "slaDueAt",
          label: "Deadline",
          render: (r) => <SlaCell due={r.slaDueAt} status={r.status} />,
        },
      ]}
      fields={[
        { name: "subject", label: "Subject", required: true },
        { name: "ticketNumber", label: "Ticket number", required: true },
        { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" } },
        {
          name: "projectId",
          label: "Related project",
          ref: { resource: "projects", label: "name" },
        },
        {
          name: "category",
          label: "Category",
          type: "select",
          options: [
            "incident",
            "service_request",
            "access",
            "hardware",
            "network",
            "software",
            "security",
            "other",
          ],
        },
        { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["open", "triaged", "in_progress", "waiting_client", "resolved", "closed"],
        },
        { name: "description", label: "Description", type: "textarea", full: true },
      ]}
      defaults={() => ({ ticketNumber: docNumber("TKT"), status: "open", priority: "medium" })}
    />
  );
}
