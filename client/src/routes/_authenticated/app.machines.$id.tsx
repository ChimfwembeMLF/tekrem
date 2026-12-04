import { createFileRoute } from "@tanstack/react-router";
import { Wrench } from "lucide-react";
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
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/machines/$id")({
  head: () => ({ meta: [{ title: "Machine — Tekrem" }] }),
  component: MachineDetail,
});

function MachineDetail() {
  const { id } = Route.useParams();
  const machine = useQuery({ queryKey: ["records", "machines", id], queryFn: () => getRecord("machines", id) });
  const m = machine.data as any;
  const workstations = useResourceList("workstations", { machineId: id, take: 100 });
  const runs = useResourceList("print-runs", { machineId: id, take: 50, sort: "createdAt", order: "DESC" });

  if (machine.isLoading) return <DetailLoader />;
  if (!m) return <DetailNotFound label="machine" />;

  const wsRows = (workstations.data?.data ?? []) as any[];
  const runRows = (runs.data?.data ?? []) as any[];

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/machines" label="Machines" />
        <DetailHeader
          icon={<Wrench className="h-5 w-5" />}
          title={m.name}
          subtitle={m.model}
          right={<StatusBadge value={m.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Type" value={m.machineType} />
          <DetailField label="Location" value={m.location} />
          <DetailField label="Capacity / hour" value={m.capacityPerHour} />
          <DetailField label="Last service" value={m.lastServiceDate ? shortDate(m.lastServiceDate) : null} />
          <DetailField label="Next service" value={m.nextServiceDate ? shortDate(m.nextServiceDate) : null} />
          {m.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={m.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <DetailSection title="Workstations" count={wsRows.length}>
          <div className="divide-y divide-border/60">
            {wsRows.map((w) => (
              <DetailLinkRow key={w.id} primary={w.name} right={<StatusBadge value={w.stage} />} />
            ))}
            {wsRows.length === 0 && <DetailEmpty>No workstations.</DetailEmpty>}
          </div>
        </DetailSection>

        <DetailSection title="Recent print runs" count={runRows.length}>
          <div className="divide-y divide-border/60">
            {runRows.map((r) => (
              <DetailLinkRow
                key={r.id}
                to="/app/printing/$id"
                params={{ id: r.id }}
                primary={`${r.sheetsPrinted ?? 0} / ${r.sheetsPlanned ?? 0} sheets`}
                secondary={r.startedAt ? shortDate(r.startedAt) : undefined}
              />
            ))}
            {runRows.length === 0 && <DetailEmpty>No print runs.</DetailEmpty>}
          </div>
        </DetailSection>
      </div>
    </div>
  );
}
