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
import { apiClient } from "@/lib/api-client";
import { humanize, money, shortDate } from "@/lib/erp";

interface RelayIntent {
  id: string;
  relayReference: string;
  relayInvoiceId: string | null;
  transactionId: string | null;
  status: string;
  amountMinor: number;
  currency: string;
  qrUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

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
  // The Relay pay-intent behind this payment, for mobile-money payments only.
  const intent = useQuery({
    queryKey: ["payments", id, "relay-intent"],
    queryFn: () => apiClient.get<RelayIntent | null>(`/payments/${id}/relay-intent`),
    enabled: p?.method === "mobile_money",
  });

  if (payment.isLoading) return <DetailLoader />;
  if (!p) return <DetailNotFound label="payment" />;

  const inv = invoice.data as any;
  const c = client.data as any;
  const relay = intent.data ?? null;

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

      {relay && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="font-display text-lg">Mobile money (Relay)</CardTitle>
            <StatusBadge value={relay.status} />
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <DetailField label="Relay reference" value={relay.relayReference} />
            <DetailField label="Transaction ID" value={relay.transactionId} />
            <DetailField label="Relay invoice ID" value={relay.relayInvoiceId} />
            <DetailField
              label="Intent amount"
              value={money(relay.amountMinor / 100, relay.currency)}
            />
            <DetailField label="Intent created" value={shortDate(relay.createdAt)} />
            <DetailField label="Last update" value={shortDate(relay.updatedAt)} />
            {relay.qrUrl && (
              <div className="col-span-2 md:col-span-3">
                <DetailField
                  label="Hosted pay page"
                  value={
                    <a
                      href={relay.qrUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all text-primary hover:underline"
                    >
                      {relay.qrUrl}
                    </a>
                  }
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
