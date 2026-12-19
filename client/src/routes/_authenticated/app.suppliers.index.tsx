import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, type Column, type Field } from "@/components/erp/data-page";

export const Route = createFileRoute("/_authenticated/app/suppliers/")({
  head: () => ({
    meta: [
      { title: "Suppliers — Tekrem" },
      {
        name: "description",
        content: "Manage print and material suppliers, contacts and sourcing categories.",
      },
      { property: "og:title", content: "Suppliers — Tekrem" },
      {
        property: "og:description",
        content: "Manage suppliers, contacts and sourcing categories.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SuppliersPage,
});

const fields: Field[] = [
  { name: "name", label: "Supplier name", required: true, section: "Supplier" },
  { name: "contactName", label: "Contact person", section: "Supplier" },
  { name: "category", label: "Category", section: "Supplier" },
  { name: "active", label: "Active", type: "switch", section: "Supplier" },
  { name: "email", label: "Email", type: "email", section: "Contact" },
  { name: "phone", label: "Phone", section: "Contact" },
  { name: "address", label: "Address", full: true, section: "Contact" },
  { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
];

const columns: Column[] = [
  { key: "name", label: "Supplier" },
  { key: "contactName", label: "Contact" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "category", label: "Category" },
  { key: "active", label: "Status", render: (r) => (r.active ? "Active" : "Inactive") },
];

function SuppliersPage() {
  return (
    <DataPage
      resource="suppliers"
      title="Suppliers"
      description="Your vendor book — materials, print partners and service providers."
      icon={Building2}
      columns={columns}
      fields={fields}
      searchKeys={["name", "contactName", "category", "email"]}
      orderBy={{ column: "name", ascending: true }}
      defaults={() => ({ active: true })}
      emptyLabel="No suppliers yet."
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/suppliers/$id" params={{ id: row.id }}>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
