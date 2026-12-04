import { createFileRoute, Link } from "@tanstack/react-router";
import { Package, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, refName, type Column, type Field } from "@/components/erp/data-page";
import { money } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/inventory/")({
  head: () => ({
    meta: [
      { title: "Inventory — Tekrem" },
      {
        name: "description",
        content: "Item catalogue, stock on hand and reorder levels across every location.",
      },
      { property: "og:title", content: "Inventory — Tekrem" },
      {
        property: "og:description",
        content: "Item catalogue, stock on hand and reorder levels across locations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InventoryPage,
});

const fields: Field[] = [
  { name: "sku", label: "SKU", required: true, section: "Item" },
  { name: "name", label: "Item name", required: true, section: "Item" },
  { name: "category", label: "Category", section: "Item" },
  { name: "unit", label: "Unit of measure", required: true, section: "Item" },
  { name: "reorderLevel", label: "Reorder level", type: "number", section: "Stock", hint: "Flag the item as low when quantity drops below this." },
  { name: "unitCost", label: "Unit cost", type: "number", section: "Stock" },
  { name: "location", label: "Location / warehouse", section: "Stock" },
  {
    name: "supplierId",
    label: "Preferred supplier",
    ref: { resource: "suppliers", label: "name" },
    section: "Stock",
  },
];

const columns: Column[] = [
  { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
  { key: "name", label: "Item" },
  { key: "category", label: "Category" },
  { key: "location", label: "Location" },
  {
    key: "quantity",
    label: "On hand",
    align: "right",
    render: (r) => (
      <span
        className={
          Number(r.quantity) <= Number(r.reorderLevel)
            ? "font-mono text-xs text-destructive"
            : "font-mono text-xs"
        }
      >
        {Number(r.quantity)} {r.unit}
      </span>
    ),
  },
  { key: "reorderLevel", label: "Reorder at", align: "right" },
  { key: "unitCost", label: "Unit cost", align: "right", render: (r) => money(r.unitCost) },
  {
    key: "supplierId",
    label: "Supplier",
    render: (r, l) => refName(l, "suppliers", r.supplierId, "name"),
  },
];

function InventoryPage() {
  return (
    <DataPage
      resource="inventory-items"
      title="Inventory"
      description="Item catalogue, stock on hand and reorder thresholds across all locations."
      icon={Package}
      columns={columns}
      fields={fields}
      searchKeys={["name", "sku", "category", "location"]}
      orderBy={{ column: "name", ascending: true }}
      defaults={() => ({ quantity: 0, reorderLevel: 0, unitCost: 0, unit: "pcs" })}
      emptyLabel="No stock items yet — add your first item."
      actions={(row) => (
        <Button asChild size="icon" variant="ghost" className="h-8 w-8">
          <Link to="/app/inventory/$id" params={{ id: row.id }}>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
