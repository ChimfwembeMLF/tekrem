import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingCart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataPage,
  StatusBadge,
  refName,
  type Column,
  type Field,
} from "@/components/erp/data-page";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/procurement/")({
  head: () => ({
    meta: [
      { title: "Procurement — Tekrem" },
      {
        name: "description",
        content: "Raise supplier purchase orders, approve, receive stock and track spend.",
      },
      { property: "og:title", content: "Procurement — Tekrem" },
      {
        property: "og:description",
        content: "Raise purchase orders, approve, receive stock and track spend.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProcurementPage,
});

const STATUSES = ["draft", "sent", "partial", "received", "cancelled"];

const fields: Field[] = [
  { name: "supplierId", label: "Supplier", ref: { resource: "suppliers", label: "name" }, section: "Order" },
  { name: "status", label: "Status", type: "select", options: STATUSES, section: "Order" },
  { name: "currency", label: "Currency", section: "Order" },
  { name: "orderDate", label: "Order date", type: "date", section: "Dates" },
  { name: "expectedDate", label: "Expected date", type: "date", section: "Dates" },
  { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
];

const columns: Column[] = [
  {
    key: "poNumber",
    label: "PO",
    render: (r) => <span className="font-mono text-xs">{r.poNumber}</span>,
  },
  {
    key: "supplierId",
    label: "Supplier",
    render: (r, l) => refName(l, "suppliers", r.supplierId, "name"),
  },
  { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
  { key: "orderDate", label: "Ordered", render: (r) => shortDate(r.orderDate) },
  { key: "expectedDate", label: "Expected", render: (r) => shortDate(r.expectedDate) },
  { key: "total", label: "Total", align: "right", render: (r) => money(r.total, r.currency) },
];

function ProcurementPage() {
  return (
    <DataPage
      resource="purchase-orders"
      title="Procurement"
      description="Purchase orders with line items, approval and receiving that updates stock automatically."
      icon={ShoppingCart}
      columns={columns}
      fields={fields}
      searchKeys={["poNumber", "notes"]}
      defaults={() => ({
        status: "draft",
        orderDate: new Date().toISOString().slice(0, 10),
        currency: "ZMW",
        total: 0,
      })}
      emptyLabel="No purchase orders yet."
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/procurement/$id" params={{ id: row.id }}>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
