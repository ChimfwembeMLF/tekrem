import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { docNumber, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/quotations/")({
  head: () => ({
    meta: [
      { title: "Quotations — Tekrem" },
      { name: "description", content: "Build, send and track client quotations." },
    ],
  }),
  component: QuotesPage,
});

function QuotesPage() {
  return (
    <DataPage
      resource="quotes"
      title="Quotations"
      description="Priced proposals waiting on client decisions."
      icon={FileText}
      searchKeys={["quoteNumber", "title"]}
      columns={[
        {
          key: "quoteNumber",
          label: "Number",
          render: (r) => <span className="font-mono text-xs">{r.quoteNumber}</span>,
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
        { key: "issueDate", label: "Issued", render: (r) => shortDate(r.issueDate) },
        { key: "total", label: "Total", align: "right", render: (r) => money(r.total, r.currency) },
      ]}
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/quotations/$id" params={{ id: row.id }}>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
      fields={[
        { name: "title", label: "Title", required: true },
        { name: "quoteNumber", label: "Quote number", required: true },
        { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" } },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["draft", "sent", "accepted", "rejected", "expired"],
        },
        { name: "issueDate", label: "Issue date", type: "date" },
        { name: "validUntil", label: "Valid until", type: "date" },
        { name: "taxRate", label: "Tax rate (%)", type: "number" },
        { name: "discount", label: "Discount", type: "number" },
        { name: "notes", label: "Notes", type: "textarea", full: true },
      ]}
      defaults={() => ({
        status: "draft",
        quoteNumber: docNumber("QT"),
        currency: "ZMW",
        taxRate: 16,
      })}
    />
  );
}
