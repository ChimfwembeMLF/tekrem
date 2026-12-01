import { createFileRoute } from "@tanstack/react-router";
import { Building2 } from "lucide-react";
import { DataPage, type Column, type Field } from "@/components/erp/data-page";

export const Route = createFileRoute("/_authenticated/app/suppliers")({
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
  { name: "name", label: "Supplier name", required: true },
  { name: "contactName", label: "Contact person" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone" },
  { name: "category", label: "Category" },
  { name: "address", label: "Address", full: true },
  { name: "active", label: "Active", type: "switch" },
  { name: "notes", label: "Notes", type: "textarea", full: true },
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
    />
  );
}
