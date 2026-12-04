import { createFileRoute } from "@tanstack/react-router";
import { Factory } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/erp/data-page";
import {
  DetailBack,
  DetailField,
  DetailHeader,
  DetailLinkRow,
  DetailLoader,
  DetailNotFound,
  DetailSection,
} from "@/components/erp/detail-kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord } from "@/features/records";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/production/$id")({
  head: () => ({ meta: [{ title: "Production job — Tekrem" }] }),
  component: ProductionJobDetail,
});

function ProductionJobDetail() {
  const { id } = Route.useParams();
  const job = useQuery({
    queryKey: ["records", "production-jobs", id],
    queryFn: () => getRecord("production-jobs", id),
  });
  const j = job.data as any;
  const client = useQuery({
    queryKey: ["records", "clients", j?.clientId],
    queryFn: () => getRecord("clients", j.clientId),
    enabled: !!j?.clientId,
  });
  const project = useQuery({
    queryKey: ["records", "projects", j?.projectId],
    queryFn: () => getRecord("projects", j.projectId),
    enabled: !!j?.projectId,
  });
  const machine = useQuery({
    queryKey: ["records", "machines", j?.machineId],
    queryFn: () => getRecord("machines", j.machineId),
    enabled: !!j?.machineId,
  });

  if (job.isLoading) return <DetailLoader />;
  if (!j) return <DetailNotFound label="job" />;

  const c = client.data as any;
  const proj = project.data as any;
  const m = machine.data as any;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/production" label="Production" />
        <DetailHeader
          icon={<Factory className="h-5 w-5" />}
          title={j.title}
          subtitle={j.jobNumber}
          right={<StatusBadge value={j.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Priority" value={<StatusBadge value={j.priority} />} />
          <DetailField label="Quantity" value={j.quantity} />
          <DetailField label="Substrate" value={j.substrate} />
          <DetailField label="Finishing" value={j.finishing} />
          <DetailField label="Machine" value={m?.name} />
          <DetailField label="Scheduled start" value={j.scheduledStart ? shortDate(j.scheduledStart) : null} />
          <DetailField label="Scheduled end" value={j.scheduledEnd ? shortDate(j.scheduledEnd) : null} />
          {j.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={j.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      {(c || proj) && (
        <DetailSection title="Related">
          <div className="divide-y divide-border/60">
            {c && (
              <DetailLinkRow
                to="/app/clients/$id"
                params={{ id: c.id }}
                primary={c.name}
                secondary="Client"
              />
            )}
            {proj && (
              <DetailLinkRow
                to="/app/projects/$id"
                params={{ id: proj.id }}
                primary={proj.name}
                secondary="Project"
                right={<StatusBadge value={proj.status} />}
              />
            )}
          </div>
        </DetailSection>
      )}
    </div>
  );
}
