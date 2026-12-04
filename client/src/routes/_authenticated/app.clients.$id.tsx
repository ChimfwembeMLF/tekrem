import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/app/clients/$id")({
  head: () => ({ meta: [{ title: "Client — Tekrem" }] }),
  component: ClientDetail,
});

function ClientDetail() {
  const { id } = Route.useParams();
  const client = useQuery({ queryKey: ["records", "clients", id], queryFn: () => getRecord("clients", id) });
  const c = client.data as any;

  const projects = useResourceList("projects", { clientId: id, take: 100, sort: "createdAt", order: "DESC" });
  const quotes = useResourceList("quotes", { clientId: id, take: 100, sort: "createdAt", order: "DESC" });
  const invoices = useResourceList("invoices", { clientId: id, take: 100, sort: "createdAt", order: "DESC" });
  const tickets = useResourceList("support-tickets", { clientId: id, take: 100, sort: "createdAt", order: "DESC" });

  if (client.isLoading) return <DetailLoader />;
  if (!c) return <DetailNotFound label="client" />;

  const projectRows = (projects.data?.data ?? []) as any[];
  const quoteRows = (quotes.data?.data ?? []) as any[];
  const invoiceRows = (invoices.data?.data ?? []) as any[];
  const ticketRows = (tickets.data?.data ?? []) as any[];
  const outstanding = invoiceRows.reduce(
    (s, i) => s + (Number(i.total ?? 0) - Number(i.amountPaid ?? 0)),
    0,
  );

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/clients" label="Clients" />
        <DetailHeader
          icon={<Users className="h-5 w-5" />}
          title={c.name}
          subtitle={c.company}
          right={<StatusBadge value={c.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Email" value={c.email} />
          <DetailField label="Phone" value={c.phone} />
          <DetailField label="Industry" value={c.industry} />
          <DetailField label="City" value={c.city} />
          <DetailField label="Country" value={c.country} />
          <DetailField label="Portal" value={c.portalUserId ? "Active" : "—"} />
          <DetailField label="Added" value={shortDate(c.createdAt)} />
          <DetailField label="Outstanding" value={invoiceRows.length ? money(outstanding) : null} />
          {c.address && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Address" value={c.address} />
            </div>
          )}
          {c.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={c.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <DetailSection title="Projects" count={projectRows.length}>
          <div className="divide-y divide-border/60">
            {projectRows.map((p) => (
              <DetailLinkRow
                key={p.id}
                to="/app/projects/$id"
                params={{ id: p.id }}
                primary={p.name}
                secondary={`${p.code ?? ""} · ${p.progress ?? 0}% complete`}
                right={<StatusBadge value={p.status} />}
              />
            ))}
            {projectRows.length === 0 && <DetailEmpty>No projects yet.</DetailEmpty>}
          </div>
        </DetailSection>

        <DetailSection title="Quotations" count={quoteRows.length}>
          <div className="divide-y divide-border/60">
            {quoteRows.map((q) => (
              <DetailLinkRow
                key={q.id}
                to="/app/quotations/$id"
                params={{ id: q.id }}
                primary={q.title}
                secondary={q.quoteNumber}
                right={
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-medium">{money(q.total, q.currency)}</span>
                    <StatusBadge value={q.status} />
                  </span>
                }
              />
            ))}
            {quoteRows.length === 0 && <DetailEmpty>No quotations yet.</DetailEmpty>}
          </div>
        </DetailSection>

        <DetailSection title="Invoices" count={invoiceRows.length}>
          <div className="divide-y divide-border/60">
            {invoiceRows.map((i) => (
              <DetailLinkRow
                key={i.id}
                to="/app/finance/invoices/$id"
                params={{ id: i.id }}
                primary={i.invoiceNumber}
                secondary={i.dueDate ? `Due ${shortDate(i.dueDate)}` : undefined}
                right={
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-medium">{money(i.total, i.currency)}</span>
                    <StatusBadge value={i.status} />
                  </span>
                }
              />
            ))}
            {invoiceRows.length === 0 && <DetailEmpty>No invoices yet.</DetailEmpty>}
          </div>
        </DetailSection>

        <DetailSection title="Support tickets" count={ticketRows.length}>
          <div className="divide-y divide-border/60">
            {ticketRows.map((t) => (
              <DetailLinkRow
                key={t.id}
                to="/app/support/$id"
                params={{ id: t.id }}
                primary={t.subject}
                secondary={t.ticketNumber}
                right={<StatusBadge value={t.status} />}
              />
            ))}
            {ticketRows.length === 0 && <DetailEmpty>No tickets yet.</DetailEmpty>}
          </div>
        </DetailSection>
      </div>
    </div>
  );
}
