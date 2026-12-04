import { createFileRoute } from "@tanstack/react-router";
import { Building2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/erp/data-page";
import {
  DetailBack,
  DetailEmpty,
  DetailField,
  DetailHeader,
  DetailLinkRow,
  DetailLoader,
  DetailNotFound,
  DetailSection,
} from "@/components/erp/detail-kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord, useResourceList } from "@/features/records";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/suppliers/$id")({
  head: () => ({ meta: [{ title: "Supplier — Tekrem" }] }),
  component: SupplierDetail,
});

function SupplierDetail() {
  const { id } = Route.useParams();
  const supplier = useQuery({
    queryKey: ["records", "suppliers", id],
    queryFn: () => getRecord("suppliers", id),
  });
  const s = supplier.data as any;
  const pos = useResourceList("purchase-orders", { supplierId: id, take: 100, sort: "createdAt", order: "DESC" });

  if (supplier.isLoading) return <DetailLoader />;
  if (!s) return <DetailNotFound label="supplier" />;

  const poRows = (pos.data?.data ?? []) as any[];
  const totalOrdered = poRows.reduce((sum, p) => sum + Number(p.total ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/suppliers" label="Suppliers" />
        <DetailHeader
          icon={<Building2 className="h-5 w-5" />}
          title={s.name}
          subtitle={s.category}
          right={<StatusBadge value={s.active ? "active" : "inactive"} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Contact" value={s.contactName} />
          <DetailField label="Email" value={s.email} />
          <DetailField label="Phone" value={s.phone} />
          <DetailField label="Category" value={s.category} />
          <DetailField label="Added" value={shortDate(s.createdAt)} />
          <DetailField label="Total ordered" value={poRows.length ? money(totalOrdered) : null} />
          {s.address && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Address" value={s.address} />
            </div>
          )}
          {s.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={s.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      <DetailSection title="Purchase orders" count={poRows.length}>
        <div className="divide-y divide-border/60">
          {poRows.map((po) => (
            <DetailLinkRow
              key={po.id}
              to="/app/procurement/$id"
              params={{ id: po.id }}
              primary={po.poNumber}
              secondary={po.orderDate ? shortDate(po.orderDate) : undefined}
              right={
                <span className="flex items-center gap-2">
                  <span className="text-sm font-medium">{money(po.total)}</span>
                  <StatusBadge value={po.status} />
                </span>
              }
            />
          ))}
          {poRows.length === 0 && <DetailEmpty>No purchase orders yet.</DetailEmpty>}
        </div>
      </DetailSection>
    </div>
  );
}
