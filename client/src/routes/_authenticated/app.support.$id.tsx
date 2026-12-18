import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy } from "lucide-react";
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
import { TicketAssist } from "@/components/support/ticket-assist";
import { getRecord } from "@/features/records";
import { humanize, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/support/$id")({
  head: () => ({ meta: [{ title: "Support ticket — Tekrem" }] }),
  component: TicketDetail,
});

function TicketDetail() {
  const { id } = Route.useParams();
  const ticket = useQuery({
    queryKey: ["records", "support-tickets", id],
    queryFn: () => getRecord("support-tickets", id),
  });
  const t = ticket.data as any;
  const client = useQuery({
    queryKey: ["records", "clients", t?.clientId],
    queryFn: () => getRecord("clients", t.clientId),
    enabled: !!t?.clientId,
  });
  const project = useQuery({
    queryKey: ["records", "projects", t?.projectId],
    queryFn: () => getRecord("projects", t.projectId),
    enabled: !!t?.projectId,
  });

  if (ticket.isLoading) return <DetailLoader />;
  if (!t) return <DetailNotFound label="ticket" />;

  const c = client.data as any;
  const proj = project.data as any;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/support" label="Support tickets" />
        <DetailHeader
          icon={<LifeBuoy className="h-5 w-5" />}
          title={t.subject}
          subtitle={t.ticketNumber}
          right={<StatusBadge value={t.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Priority" value={<StatusBadge value={t.priority} />} />
          <DetailField label="Category" value={t.category ? humanize(t.category) : null} />
          <DetailField label="Opened" value={shortDate(t.createdAt)} />
          <DetailField label="SLA due" value={t.slaDueAt ? shortDate(t.slaDueAt) : null} />
          <DetailField label="Resolved" value={t.resolvedAt ? shortDate(t.resolvedAt) : null} />
          {t.description && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Description" value={t.description} />
            </div>
          )}
        </CardContent>
      </Card>

      <TicketAssist
        ticket={{
          id: t.id,
          subject: t.subject,
          description: t.description,
          category: t.category,
          priority: t.priority,
        }}
      />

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
