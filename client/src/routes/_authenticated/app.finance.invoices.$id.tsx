import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/erp/data-page";
import { LineItems } from "@/components/erp/line-items";
import { createRecord, getRecord, listRecords, useResourceList } from "@/features/records";
import { useOrganization } from "@/features/organization";
import { ApiError } from "@/lib/api-client";
import { printTekremDocument } from "@/lib/documents";
import { humanize, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/finance/invoices/$id")({
  head: () => ({
    meta: [
      { title: "Invoice — Tekrem" },
      {
        name: "description",
        content: "Invoice line items, totals and reconciled client payments.",
      },
      { property: "og:title", content: "Invoice — Tekrem" },
      {
        property: "og:description",
        content: "Invoice line items, totals and reconciled client payments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InvoiceDetail,
});

const METHODS = ["cash", "bank_transfer", "mobile_money", "card", "cheque", "other"];

function InvoiceDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const [pay, setPay] = useState<Record<string, any>>({
    amount: "",
    method: "bank_transfer",
    reference: "",
  });

  const invoice = useQuery({
    queryKey: ["records", "invoices", id],
    queryFn: () => getRecord("invoices", id, { include: ["client"] }),
  });

  const payments = useResourceList("payments", {
    invoiceId: id,
    sort: "paidAt",
    order: "DESC",
    take: 1000,
  });

  const inv = invoice.data as any;
  const { data: org } = useOrganization();

  const downloadPdf = async () => {
    if (!inv) return;
    try {
      const items = await listRecords("invoice-items", {
        invoiceId: id,
        sort: "position",
        order: "ASC",
        take: 1000,
      });
      const clientAddress = [inv.client?.addressLine, inv.client?.city, inv.client?.country]
        .filter(Boolean)
        .join(", ");
      printTekremDocument({
        kind: "invoice",
        org,
        number: inv.invoiceNumber,
        date: inv.issueDate,
        dueDate: inv.dueDate,
        orderNumber: inv.orderNumber ?? null,
        clientName: inv.client?.name ?? null,
        clientTpin: inv.client?.tpin ?? null,
        clientAddress: clientAddress || null,
        items: (items.data ?? []).map((it: any) => ({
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
        currency: inv.currency,
      });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not prepare the document");
    }
  };

  const addPayment = useMutation({
    mutationFn: () => {
      const amount = Number(pay.amount || 0);
      if (!amount) throw new ApiError(422, "Enter a payment amount");
      return createRecord("payments", {
        invoiceId: id,
        clientId: inv?.clientId ?? null,
        amount,
        method: pay.method,
        reference: pay.reference || null,
      });
    },
    onSuccess: () => {
      toast.success("Payment recorded and reconciled");
      setPay({ amount: "", method: "bank_transfer", reference: "" });
      qc.invalidateQueries();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof ApiError ? error.message : "Could not record payment"),
  });

  const balance = Number(inv?.total ?? 0) - Number(inv?.amountPaid ?? 0);
  const paymentRows = (payments.data?.data ?? []) as any[];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/app/finance">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to invoicing
        </Link>
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {inv?.invoiceNumber ?? "Invoice"}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {inv?.client?.name ?? "No client"} · issued {shortDate(inv?.issueDate)} · due{" "}
            {shortDate(inv?.dueDate)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={inv?.status} />
          {inv && (
            <Button size="sm" variant="outline" onClick={downloadPdf}>
              <Download className="mr-1 h-4 w-4" />
              Download
            </Button>
          )}
        </div>
      </div>

      <LineItems
        resource="invoice-items"
        parentKey="invoiceId"
        parentId={id}
        priceColumn="unitPrice"
        currency={inv?.currency ?? "ZMW"}
        positioned
        readOnly={inv?.status === "void"}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Payments</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="hidden md:table">
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentRows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">
                      <Link
                        to="/app/finance/payments/$id"
                        params={{ id: p.id }}
                        className="hover:text-primary hover:underline"
                      >
                        {shortDate(p.paidAt)}
                      </Link>
                    </TableCell>
                    <TableCell>{humanize(p.method)}</TableCell>
                    <TableCell className="font-mono text-xs">{p.reference ?? "—"}</TableCell>
                    <TableCell className="text-right">{money(p.amount, inv?.currency)}</TableCell>
                  </TableRow>
                ))}
                {!payments.isLoading && paymentRows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No payments received yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <div className="space-y-2 p-4 md:hidden">
              {paymentRows.map((p) => (
                <Link
                  key={p.id}
                  to="/app/finance/payments/$id"
                  params={{ id: p.id }}
                  className="block rounded-xl border border-border p-3 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{humanize(p.method)}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {shortDate(p.paidAt)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-medium">
                      {money(p.amount, inv?.currency)}
                    </span>
                  </div>
                  {p.reference && (
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      Ref: {p.reference}
                    </p>
                  )}
                </Link>
              ))}
              {!payments.isLoading && paymentRows.length === 0 && (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No payments received yet.
                </p>
              )}
            </div>
            <form
              className="grid grid-cols-1 gap-3 border-t border-border p-4 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                addPayment.mutate();
              }}
            >
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input
                  type="number"
                  step="any"
                  value={pay.amount}
                  onChange={(e) => setPay({ ...pay, amount: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Method</Label>
                <Select value={pay.method} onValueChange={(v) => setPay({ ...pay, method: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {humanize(m)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Reference</Label>
                <Input
                  value={pay.reference}
                  onChange={(e) => setPay({ ...pay, reference: e.target.value })}
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full" disabled={addPayment.isPending}>
                  {addPayment.isPending ? (
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-1 h-4 w-4" />
                  )}
                  Record
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardContent className="space-y-2 pt-6 text-sm">
            <Row label="Subtotal" value={money(inv?.subtotal, inv?.currency)} />
            <Row label="Discount" value={money(inv?.discount, inv?.currency)} />
            <Row
              label={`Tax (${inv?.taxRate ?? 0}%)`}
              value={money(inv?.taxAmount, inv?.currency)}
            />
            <div className="border-t border-border pt-2">
              <Row label="Total" value={money(inv?.total, inv?.currency)} bold />
            </div>
            <Row label="Paid" value={money(inv?.amountPaid, inv?.currency)} />
            <div className="border-t border-border pt-2">
              <Row label="Balance due" value={money(balance, inv?.currency)} bold />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={bold ? "font-display text-lg font-bold" : "font-mono text-xs"}>{value}</span>
    </div>
  );
}
