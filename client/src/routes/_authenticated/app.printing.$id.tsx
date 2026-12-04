import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  DetailBack,
  DetailField,
  DetailHeader,
  DetailLinkRow,
  DetailLoader,
  DetailNotFound,
  DetailSection,
} from "@/components/erp/detail-kit";
import { StatusBadge } from "@/components/erp/data-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord } from "@/features/records";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/printing/$id")({
  head: () => ({ meta: [{ title: "Print run — Tekrem" }] }),
  component: PrintRunDetail,
});

function PrintRunDetail() {
  const { id } = Route.useParams();
  const run = useQuery({ queryKey: ["records", "print-runs", id], queryFn: () => getRecord("print-runs", id) });
  const r = run.data as any;
  const job = useQuery({
    queryKey: ["records", "production-jobs", r?.productionJobId],
    queryFn: () => getRecord("production-jobs", r.productionJobId),
    enabled: !!r?.productionJobId,
  });
  const machine = useQuery({
    queryKey: ["records", "machines", r?.machineId],
    queryFn: () => getRecord("machines", r.machineId),
    enabled: !!r?.machineId,
  });

  if (run.isLoading) return <DetailLoader />;
  if (!r) return <DetailNotFound label="print run" />;

  const j = job.data as any;
  const m = machine.data as any;
  const waste =
    r.sheetsPrinted && r.wasteSheets
      ? `${((Number(r.wasteSheets) / Number(r.sheetsPrinted)) * 100).toFixed(1)}%`
      : null;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/printing" label="Printing" />
        <DetailHeader
          icon={<Printer className="h-5 w-5" />}
          title={j ? j.title : "Print run"}
          subtitle={j?.jobNumber}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Machine" value={m?.name} />
          <DetailField label="Sheets planned" value={r.sheetsPlanned} />
          <DetailField label="Sheets printed" value={r.sheetsPrinted} />
          <DetailField label="Waste sheets" value={r.wasteSheets} />
          <DetailField label="Waste rate" value={waste} />
          <DetailField label="Started" value={r.startedAt ? shortDate(r.startedAt) : null} />
          <DetailField label="Ended" value={r.endedAt ? shortDate(r.endedAt) : null} />
          {r.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={r.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      {j && (
        <DetailSection title="Production job">
          <div className="divide-y divide-border/60">
            <DetailLinkRow
              to="/app/production/$id"
              params={{ id: j.id }}
              primary={j.title}
              secondary={j.jobNumber}
              right={<StatusBadge value={j.status} />}
            />
          </div>
        </DetailSection>
      )}
    </div>
  );
}
