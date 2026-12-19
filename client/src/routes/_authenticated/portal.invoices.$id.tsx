import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, Loader2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/data-page";
import { PortalBack, PortalLineItemsCard, PortalLoader } from "@/components/erp/portal-kit";
import {
  createInvoicePayLink,
  invoiceBalance,
  mobileMoneyEnabledQuery,
  type PayLink,
  portalClientQuery,
  portalInvoiceDetailQuery,
} from "@/features/portal";
import { ApiError } from "@/lib/api-client";
import { printTekremDocument } from "@/lib/documents";
import { humanize, money, shortDate } from "@/lib/erp";

/** Per-transaction mobile-money ceiling (ZMW), mirrored on the server. */
const MOBILE_MONEY_MAX = 20000;

export const Route = createFileRoute("/_authenticated/portal/invoices/$id")({
  component: PortalInvoiceDetail,
});

function PortalInvoiceDetail() {
  const { id } = Route.useParams();
  const detail = useQuery(portalInvoiceDetailQuery(id));
  const clientQuery = useQuery(portalClientQuery);
  const mobileMoney = useQuery(mobileMoneyEnabledQuery);
  const [payLink, setPayLink] = useState<PayLink | null>(null);
  const payMutation = useMutation({
    mutationFn: () => createInvoicePayLink(id),
    onSuccess: (link) => {
      setPayLink(link);
      if (link.qrUrl) window.open(link.qrUrl, "_blank", "noopener");
    },
    onError: (e) =>
      toast.error(e instanceof ApiError ? e.message : "Mobile money is unavailable right now"),
  });

  const downloadPdf = () => {
    if (!detail.data) return;
    const { invoice: inv, items } = detail.data;
    const client = clientQuery.data?.data?.[0];
    printTekremDocument({
      kind: "invoice",
      number: inv.invoiceNumber,
      date: inv.issueDate,
      dueDate: inv.dueDate,
      clientName: client?.name ?? null,
      clientAddress: client?.address ?? null,
      items: items.map((it) => ({
        quantity: it.quantity,
        description: it.description,
        unitPrice: Number(it.unitPrice ?? 0),
        amount: Number(it.lineTotal ?? 0),
      })),
      subtotal: Number(inv.subtotal ?? 0),
      taxRate: Number(inv.taxRate ?? 0),
      taxAmount: Number(inv.taxAmount ?? 0),
      discount: Number(inv.discount ?? 0),
      total: Number(inv.total ?? 0),
      currency: inv.currency ?? undefined,
      notes: inv.notes,
    });
  };

  if (detail.isLoading) return <PortalLoader />;
  if (detail.isError || !detail.data) {
    return (
      <div className="space-y-4">
        <PortalBack to="/portal/invoices">Invoices</PortalBack>
        <p className="py-16 text-center text-sm text-muted-foreground">
          We couldn't find that invoice.
        </p>
      </div>
    );
  }

  const { invoice: inv, items, payments } = detail.data;
  const cur = inv.currency ?? undefined;
  const balance = invoiceBalance(inv);
  // Mobile money is capped per transaction; a larger balance is paid down across several payments.
  const payable = Math.min(balance, MOBILE_MONEY_MAX);
  const capped = balance > MOBILE_MONEY_MAX;

  return (
    <div className="space-y-6">
      <PortalBack to="/portal/invoices">Invoices</PortalBack>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            {inv.invoiceNumber}
          </h1>
          <p className="text-xs text-muted-foreground">
            Issued {shortDate(inv.issueDate)} · Due {shortDate(inv.dueDate)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={inv.status} />
          <Button size="sm" variant="outline" onClick={downloadPdf}>
            <Download className="mr-1 h-4 w-4" /> Download
          </Button>
        </div>
      </div>

      <PortalLineItemsCard items={items} currency={cur} />

      <Card className="ml-auto w-full max-w-sm">
        <CardContent className="space-y-2 pt-6 text-sm">
          <Row label="Subtotal" value={money(inv.subtotal, cur)} />
          <Row label={`Tax (${inv.taxRate ?? 0}%)`} value={money(inv.taxAmount, cur)} />
          <Row label="Discount" value={money(inv.discount, cur)} />
          <Row label="Total" value={money(inv.total, cur)} />
          <Row label="Paid" value={money(inv.amountPaid, cur)} />
          <div className="border-t border-border pt-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">Balance due</span>
              <span
                className={`font-display text-lg font-bold ${
                  balance > 0 ? "text-amber-500" : "text-emerald-500"
                }`}
              >
                {money(balance, cur)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {mobileMoney.data?.enabled &&
        balance > 0 &&
        !["paid", "void", "draft"].includes(inv.status) && (
          <Card className="ml-auto w-full max-w-sm">
            <CardHeader>
              <CardTitle className="font-display text-lg">Pay with mobile money</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {payLink ? (
                <>
                  {payLink.qrPngBase64 && (
                    <img
                      src={`data:image/png;base64,${payLink.qrPngBase64}`}
                      alt="Scan to pay"
                      className="mx-auto h-44 w-44 rounded-lg border border-border"
                    />
                  )}
                  <p className="text-center text-muted-foreground">
                    Scan the QR with your phone, or open the secure checkout to pay{" "}
                    {money(payLink.amountMinor / 100, payLink.currency)} via MTN, Airtel or Zamtel.
                  </p>
                  {payLink.qrUrl && (
                    <Button
                      className="w-full"
                      onClick={() => window.open(payLink.qrUrl!, "_blank", "noopener")}
                    >
                      Open secure checkout
                    </Button>
                  )}
                  <p className="text-center text-xs text-muted-foreground">
                    This invoice updates automatically once your payment is confirmed.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-muted-foreground">
                    Pay {money(payable, cur)} instantly with MTN, Airtel or Zamtel mobile money.
                  </p>
                  {capped && (
                    <p className="text-xs text-muted-foreground">
                      Mobile money is limited to {money(MOBILE_MONEY_MAX, cur)} per payment. This
                      covers part of the {money(balance, cur)} balance — pay the rest with another
                      link afterwards.
                    </p>
                  )}
                  <Button
                    className="w-full"
                    onClick={() => payMutation.mutate()}
                    disabled={payMutation.isPending}
                  >
                    {payMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Smartphone className="mr-2 h-4 w-4" />
                    )}
                    Pay with mobile money
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Payment history</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/60 p-0">
          {payments.length === 0 && (
            <p className="px-6 py-6 text-center text-sm text-muted-foreground">
              No payments recorded yet.
            </p>
          )}
          {payments.map((pmt) => (
            <div key={pmt.id} className="flex items-center justify-between gap-3 px-6 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{money(Number(pmt.amount), cur)}</p>
                <p className="text-xs text-muted-foreground">
                  {humanize(pmt.method)}
                  {pmt.reference ? ` · ${pmt.reference}` : ""}
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">
                {shortDate(pmt.paidAt)}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono text-xs">{value}</span>
    </div>
  );
}
