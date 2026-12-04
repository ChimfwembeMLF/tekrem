import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { useOrganization } from "@/features/organization";
import { money, shortDate } from "@/lib/erp";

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
  const { data: org } = useOrganization();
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
        { name: "title", label: "Title", required: true, section: "Quotation" },
        { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" }, section: "Quotation" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["draft", "sent", "accepted", "rejected", "expired"],
          section: "Quotation",
        },
        { name: "issueDate", label: "Issue date", type: "date", section: "Dates" },
        { name: "validUntil", label: "Valid until", type: "date", section: "Dates" },
        { name: "taxRate", label: "Tax rate (%)", type: "number", section: "Pricing", hint: "Defaults from the organization VAT rate." },
        { name: "discount", label: "Discount", type: "number", section: "Pricing" },
        { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
      ]}
      preview={(f) => (
        <span className="text-muted-foreground">
          The reference number is assigned automatically. VAT{" "}
          <strong className="text-foreground">{Number(f.taxRate) || 0}%</strong>
          {Number(f.discount) > 0 && (
            <>
              {" "}
              and a discount of <strong className="text-foreground">{money(f.discount)}</strong>
            </>
          )}{" "}
          will apply to the line items you add after saving.
        </span>
      )}
      defaults={() => {
        const validDays = org?.quoteValidityDays ?? 30;
        const validUntil = new Date(Date.now() + validDays * 864e5).toISOString().slice(0, 10);
        return {
          status: "draft",
          issueDate: new Date().toISOString().slice(0, 10),
          validUntil,
          currency: org?.currency ?? "ZMW",
          taxRate: org ? Number(org.vatRate) : 16,
        };
      }}
    />
  );
}
