import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/data-page";
import { PortalBack, PortalKV, PortalLoader } from "@/components/erp/portal-kit";
import { getRecord } from "@/features/records";
import { humanize, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/support/$id")({
  component: PortalTicketDetail,
});

function PortalTicketDetail() {
  const { id } = Route.useParams();
  const ticket = useQuery({
    queryKey: ["portal", "ticket", id],
    queryFn: () => getRecord("support-tickets", id),
  });

  if (ticket.isLoading) return <PortalLoader />;
  const t = ticket.data as any;
  if (ticket.isError || !t) {
    return (
      <div className="space-y-4">
        <PortalBack to="/portal/support">Support</PortalBack>
        <p className="py-16 text-center text-sm text-muted-foreground">
          We couldn't find that request.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PortalBack to="/portal/support">Support</PortalBack>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t.subject}</h1>
          <p className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</p>
        </div>
        <StatusBadge value={t.status} />
      </div>

      <Card>
        <CardContent className="pt-6">
          <PortalKV
            rows={[
              ["Priority", humanize(t.priority)],
              ["Category", humanize(t.category)],
              ["Opened", shortDate(t.createdAt)],
              ["Response due", t.slaDueAt ? shortDate(t.slaDueAt) : "—"],
              ["Resolved", t.resolvedAt ? shortDate(t.resolvedAt) : "—"],
            ]}
          />
        </CardContent>
      </Card>

      {t.description && (
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Details</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm text-muted-foreground">
            {t.description}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
