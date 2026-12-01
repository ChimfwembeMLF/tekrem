import { createFileRoute } from "@tanstack/react-router";
import { Target } from "lucide-react";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/leads")({
  head: () => ({
    meta: [
      { title: "Leads — Tekrem" },
      {
        name: "description",
        content: "Track the sales pipeline from first contact to won business.",
      },
    ],
  }),
  component: LeadsPage,
});

function LeadsPage() {
  return (
    <DataPage
      resource="leads"
      title="Leads"
      description="Pipeline of opportunities in play."
      icon={Target}
      searchKeys={["title", "contactName", "company", "email"]}
      columns={[
        {
          key: "title",
          label: "Opportunity",
          render: (r) => <span className="font-medium">{r.title}</span>,
        },
        { key: "company", label: "Company" },
        { key: "stage", label: "Stage", render: (r) => <StatusBadge value={r.stage} /> },
        {
          key: "estimatedValue",
          label: "Value",
          align: "right",
          render: (r) => money(r.estimatedValue),
        },
        {
          key: "probability",
          label: "Win %",
          align: "right",
          render: (r) => `${r.probability ?? 0}%`,
        },
        {
          key: "expectedCloseDate",
          label: "Close",
          align: "right",
          render: (r) => shortDate(r.expectedCloseDate),
        },
        {
          key: "clientId",
          label: "Client",
          render: (r, l) => refName(l, "clients", r.clientId, "name"),
        },
      ]}
      fields={[
        { name: "title", label: "Opportunity title", required: true },
        {
          name: "stage",
          label: "Stage",
          type: "select",
          options: ["new", "contacted", "qualified", "proposal", "won", "lost"],
        },
        { name: "contactName", label: "Contact name" },
        { name: "company", label: "Company" },
        { name: "email", label: "Email", type: "email" },
        { name: "phone", label: "Phone" },
        { name: "source", label: "Source" },
        { name: "estimatedValue", label: "Estimated value", type: "number" },
        { name: "probability", label: "Probability (%)", type: "number" },
        { name: "expectedCloseDate", label: "Expected close", type: "date" },
        { name: "clientId", label: "Linked client", ref: { resource: "clients", label: "name" } },
        { name: "notes", label: "Notes", type: "textarea", full: true },
      ]}
      defaults={() => ({ stage: "new", probability: 20 })}
    />
  );
}
