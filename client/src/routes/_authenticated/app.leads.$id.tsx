import { createFileRoute } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";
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
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/leads/$id")({
  head: () => ({ meta: [{ title: "Lead — Tekrem" }] }),
  component: LeadDetail,
});

function LeadDetail() {
  const { id } = Route.useParams();
  const lead = useQuery({ queryKey: ["records", "leads", id], queryFn: () => getRecord("leads", id) });
  const l = lead.data as any;
  const client = useQuery({
    queryKey: ["records", "clients", l?.clientId],
    queryFn: () => getRecord("clients", l.clientId),
    enabled: !!l?.clientId,
  });

  if (lead.isLoading) return <DetailLoader />;
  if (!l) return <DetailNotFound label="lead" />;

  const c = client.data as any;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/leads" label="Leads" />
        <DetailHeader
          icon={<Megaphone className="h-5 w-5" />}
          title={l.title}
          subtitle={l.company}
          right={<StatusBadge value={l.stage} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Contact" value={l.contactName} />
          <DetailField label="Email" value={l.email} />
          <DetailField label="Phone" value={l.phone} />
          <DetailField label="Source" value={l.source} />
          <DetailField label="Estimated value" value={l.estimatedValue != null ? money(l.estimatedValue) : null} />
          <DetailField label="Probability" value={l.probability != null ? `${l.probability}%` : null} />
          <DetailField label="Expected close" value={l.expectedCloseDate ? shortDate(l.expectedCloseDate) : null} />
          {l.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={l.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      {c && (
        <DetailSection title="Linked client">
          <div className="divide-y divide-border/60">
            <DetailLinkRow to="/app/clients/$id" params={{ id: c.id }} primary={c.name} secondary={c.company} />
          </div>
        </DetailSection>
      )}
    </div>
  );
}
