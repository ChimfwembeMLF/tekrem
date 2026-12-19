import { createFileRoute, Link } from "@tanstack/react-router";
import { Target, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/leads/")({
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
        { name: "title", label: "Opportunity title", required: true, section: "Opportunity" },
        {
          name: "stage",
          label: "Stage",
          type: "select",
          options: ["new", "contacted", "qualified", "proposal", "won", "lost"],
          section: "Opportunity",
        },
        { name: "source", label: "Source", section: "Opportunity" },
        { name: "estimatedValue", label: "Estimated value", type: "number", section: "Opportunity" },
        { name: "probability", label: "Probability (%)", type: "number", section: "Opportunity", hint: "Likelihood of winning, 0–100." },
        { name: "expectedCloseDate", label: "Expected close", type: "date", section: "Opportunity" },
        { name: "contactName", label: "Contact name", section: "Contact" },
        { name: "company", label: "Company", section: "Contact" },
        { name: "email", label: "Email", type: "email", section: "Contact" },
        { name: "phone", label: "Phone", section: "Contact" },
        { name: "clientId", label: "Linked client", ref: { resource: "clients", label: "name" }, section: "Contact", hint: "Link to an existing client, if any." },
        { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
      ]}
      preview={(f) => (
        <span>
          Weighted value:{" "}
          <strong>
            {money((Number(f.estimatedValue) || 0) * ((Number(f.probability) || 0) / 100))}
          </strong>{" "}
          <span className="text-muted-foreground">
            ({money(f.estimatedValue)} × {Number(f.probability) || 0}%)
          </span>
        </span>
      )}
      defaults={() => ({ stage: "new", probability: 20 })}
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/leads/$id" params={{ id: row.id }}>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
