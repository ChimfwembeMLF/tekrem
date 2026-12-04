import { createFileRoute, Link } from "@tanstack/react-router";
import { Wallet, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataPage,
  StatusBadge,
  refName,
  type Column,
  type Field,
} from "@/components/erp/data-page";
import { useOrganization } from "@/features/organization";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/finance/")({
  head: () => ({
    meta: [
      { title: "Invoicing — Tekrem" },
      {
        name: "description",
        content: "Client invoices with line items, status tracking and payment reconciliation.",
      },
      { property: "og:title", content: "Invoicing — Tekrem" },
      {
        property: "og:description",
        content: "Invoices with line items, status tracking and payment reconciliation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FinancePage,
});

const STATUSES = ["draft", "sent", "partial", "paid", "overdue", "void"];

const fields: Field[] = [
  { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" }, section: "Invoice" },
  { name: "projectId", label: "Project", ref: { resource: "projects", label: "name" }, section: "Invoice" },
  { name: "status", label: "Status", type: "select", options: STATUSES, section: "Invoice" },
  { name: "issueDate", label: "Issue date", type: "date", section: "Dates" },
  { name: "dueDate", label: "Due date", type: "date", section: "Dates" },
  { name: "currency", label: "Currency", section: "Pricing", hint: "Defaults from the organization currency." },
  { name: "taxRate", label: "Tax rate (%)", type: "number", section: "Pricing" },
  { name: "discount", label: "Discount", type: "number", section: "Pricing" },
  { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
];

const columns: Column[] = [
  {
    key: "invoiceNumber",
    label: "Invoice",
    render: (r) => <span className="font-mono text-xs">{r.invoiceNumber}</span>,
  },
  { key: "clientId", label: "Client", render: (r, l) => refName(l, "clients", r.clientId, "name") },
  { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
  { key: "issueDate", label: "Issued", render: (r) => shortDate(r.issueDate) },
  { key: "dueDate", label: "Due", render: (r) => shortDate(r.dueDate) },
  { key: "total", label: "Total", align: "right", render: (r) => money(r.total, r.currency) },
  {
    key: "amountPaid",
    label: "Paid",
    align: "right",
    render: (r) => money(r.amountPaid, r.currency),
  },
  {
    key: "balance",
    label: "Balance",
    align: "right",
    render: (r) => money(Number(r.total ?? 0) - Number(r.amountPaid ?? 0), r.currency),
  },
];

function FinancePage() {
  const { data: org } = useOrganization();
  return (
    <DataPage
      resource="invoices"
      title="Invoicing"
      description="Invoices with line items, status tracking and payments reconciled per client."
      icon={Wallet}
      columns={columns}
      fields={fields}
      searchKeys={["invoiceNumber", "notes"]}
      defaults={() => ({
        status: "draft",
        issueDate: new Date().toISOString().slice(0, 10),
        currency: org?.currency ?? "ZMW",
        subtotal: 0,
        taxRate: org ? Number(org.vatRate) : 16,
        taxAmount: 0,
        discount: 0,
        total: 0,
        amountPaid: 0,
      })}
      emptyLabel="No invoices yet."
      preview={(f) => (
        <span className="text-muted-foreground">
          Invoice number is assigned automatically. Totals come from the line items you add; VAT{" "}
          <strong className="text-foreground">{Number(f.taxRate) || 0}%</strong> in{" "}
          <strong className="text-foreground">{f.currency || "ZMW"}</strong>.
        </span>
      )}
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/finance/invoices/$id" params={{ id: row.id }}>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
