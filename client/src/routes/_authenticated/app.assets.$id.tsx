import { createFileRoute } from "@tanstack/react-router";
import { Building2, HardDrive } from "lucide-react";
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
import { humanize, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/assets/$id")({
  head: () => ({ meta: [{ title: "Asset — Tekrem" }] }),
  component: AssetDetail,
});

function AssetDetail() {
  const { id } = Route.useParams();
  const asset = useQuery({
    queryKey: ["records", "client-assets", id],
    queryFn: () => getRecord("client-assets", id),
  });
  const a = asset.data as any;
  const client = useQuery({
    queryKey: ["records", "clients", a?.clientId],
    queryFn: () => getRecord("clients", a.clientId),
    enabled: !!a?.clientId,
  });
  const schedules = useResourceList("maintenance-schedules", { assetId: id, take: 100 });

  if (asset.isLoading) return <DetailLoader />;
  if (!a) return <DetailNotFound label="asset" />;

  const c = client.data as any;
  const scheduleRows = (schedules.data?.data ?? []) as any[];

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/assets" label="Assets" />
        <DetailHeader
          icon={<HardDrive className="h-5 w-5" />}
          title={a.name}
          subtitle={a.assetType ? humanize(a.assetType) : undefined}
          right={
            a.internal ? (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                <Building2 className="h-4 w-4" /> Tekrem
              </span>
            ) : c ? (
              <span className="text-sm text-muted-foreground">{c.name}</span>
            ) : undefined
          }
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Serial / licence" value={a.serialNumber} />
          <DetailField label="Location" value={a.location} />
          <DetailField
            label="Purchased"
            value={a.purchaseDate ? shortDate(a.purchaseDate) : null}
          />
          <DetailField
            label="Warranty until"
            value={a.warrantyUntil ? shortDate(a.warrantyUntil) : null}
          />
          {a.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={a.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      {c && (
        <DetailSection title="Client">
          <div className="divide-y divide-border/60">
            <DetailLinkRow
              to="/app/clients/$id"
              params={{ id: c.id }}
              primary={c.name}
              secondary={c.company}
            />
          </div>
        </DetailSection>
      )}

      <DetailSection title="Maintenance schedules" count={scheduleRows.length}>
        <div className="divide-y divide-border/60">
          {scheduleRows.map((m) => (
            <DetailLinkRow
              key={m.id}
              primary={m.title}
              secondary={m.frequency ? humanize(m.frequency) : undefined}
              right={
                <span className="text-xs text-muted-foreground">
                  {m.nextDue ? `Due ${shortDate(m.nextDue)}` : m.active ? "Active" : "Paused"}
                </span>
              }
            />
          ))}
          {scheduleRows.length === 0 && <DetailEmpty>No maintenance scheduled.</DetailEmpty>}
        </div>
      </DetailSection>
    </div>
  );
}
