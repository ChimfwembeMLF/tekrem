import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Banknote } from "lucide-react";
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
import { StatusBadge } from "@/components/erp/data-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord } from "@/features/records";
import { humanize, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/finance/payments/$id")({
  head: () => ({ meta: [{ title: "Payment — Tekrem" }] }),
  component: PaymentDetail,
});

function PaymentDetail() {
  const { id } = Route.useParams();
  const payment = useQuery({
    queryKey: ["records", "payments", id],
    queryFn: () => getRecord("payments", id),
  });
  const p = payment.data as any;
  const invoice = useQuery({
    queryKey: ["records", "invoices", p?.invoiceId],
    queryFn: () => getRecord("invoices", p.invoiceId),
    enabled: !!p?.invoiceId,
  });
  const client = useQuery({
    queryKey: ["records", "clients", p?.clientId],
    queryFn: () => getRecord("clients", p.clientId),
    enabled: !!p?.clientId,
  });

  if (payment.isLoading) return <DetailLoader />;
  if (!p) return <DetailNotFound label="payment" />;

  const inv = invoice.data as any;
  const c = client.data as any;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/finance" label="Finance" />
        <DetailHeader
          icon={<Banknote className="h-5 w-5" />}
          title={money(Number(p.amount))}
          subtitle={p.reference || "Payment"}
          right={<StatusBadge value={p.method} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Amount" value={money(Number(p.amount))} />
          <DetailField label="Method" value={humanize(p.method)} />
          <DetailField label="Reference" value={p.reference} />
          <DetailField label="Paid on" value={p.paidAt ? shortDate(p.paidAt) : null} />
          <DetailField label="Recorded" value={shortDate(p.createdAt)} />
          {p.notes && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Notes" value={p.notes} />
            </div>
          )}
        </CardContent>
      </Card>

      {(inv || c) && (
        <DetailSection title="Related">
          <div className="divide-y divide-border/60">
            {inv && (
              <DetailLinkRow
                to="/app/finance/invoices/$id"
                params={{ id: inv.id }}
                primary={inv.invoiceNumber}
                secondary="Invoice"
                right={<StatusBadge value={inv.status} />}
              />
            )}
            {c && (
              <DetailLinkRow
                to="/app/clients/$id"
                params={{ id: c.id }}
                primary={c.name}
                secondary="Client"
              />
            )}
            {!inv && !c && <DetailEmpty>No linked records.</DetailEmpty>}
          </div>
        </DetailSection>
      )}
    </div>
  );
}
