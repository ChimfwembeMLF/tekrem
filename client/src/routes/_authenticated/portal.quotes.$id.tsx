import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, X, Loader2, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "@/components/erp/data-page";
import { PortalBack, PortalLineItemsCard, PortalLoader } from "@/components/erp/portal-kit";
import {
  portalClientQuery,
  portalQuoteDetailQuery,
  quoteNeedsResponse,
  respondToQuote,
} from "@/features/portal";
import { ApiError } from "@/lib/api-client";
import { printTekremDocument } from "@/lib/documents";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/quotes/$id")({
  component: PortalQuoteDetail,
});

function PortalQuoteDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const detail = useQuery(portalQuoteDetailQuery(id));
  const clientQuery = useQuery(portalClientQuery);
  const [action, setAction] = useState<"accept" | "reject" | null>(null);

  const downloadPdf = () => {
    if (!detail.data) return;
    const { quote: q, items } = detail.data;
    const client = clientQuery.data?.data?.[0];
    printTekremDocument({
      kind: "quotation",
      number: q.quoteNumber,
      date: q.issueDate,
      validUntil: q.validUntil,
      clientName: client?.name ?? null,
      clientAddress: client?.address ?? null,
      items: items.map((it) => ({
        quantity: it.quantity,
        description: it.description,
        unitPrice: Number(it.unitPrice ?? 0),
        amount: Number(it.lineTotal ?? 0),
      })),
      subtotal: Number(q.subtotal ?? 0),
      taxRate: Number(q.taxRate ?? 0),
      taxAmount: Number(q.taxAmount ?? 0),
      discount: Number(q.discount ?? 0),
      total: Number(q.total ?? 0),
      currency: q.currency ?? undefined,
      notes: q.notes,
    });
  };

  const respond = useMutation({
    mutationFn: (a: "accept" | "reject") => respondToQuote(id, a),
    onSuccess: (_d, a) => {
      toast.success(a === "accept" ? "Quotation accepted" : "Quotation declined");
      setAction(null);
      qc.invalidateQueries({ queryKey: ["portal"] });
    },
    onError: (e) =>
      toast.error(e instanceof ApiError ? e.message : "Could not update the quotation"),
  });

  if (detail.isLoading) return <PortalLoader />;
  if (detail.isError || !detail.data) {
    return (
      <div className="space-y-4">
        <PortalBack to="/portal/quotes">Quotations</PortalBack>
        <p className="py-16 text-center text-sm text-muted-foreground">
          We couldn't find that quotation.
        </p>
      </div>
    );
  }

  const { quote: q, items } = detail.data;
  const cur = q.currency ?? undefined;

  return (
    <div className="space-y-6">
      <PortalBack to="/portal/quotes">Quotations</PortalBack>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{q.title}</h1>
          <p className="font-mono text-xs text-muted-foreground">
            {q.quoteNumber} · issued {shortDate(q.issueDate)} · valid until{" "}
            {shortDate(q.validUntil)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={q.status} />
          <Button size="sm" variant="outline" onClick={downloadPdf}>
            <Download className="mr-1 h-4 w-4" /> Download
          </Button>
        </div>
      </div>

      {quoteNeedsResponse(q) && (
        <div className="flex gap-2">
          <Button onClick={() => setAction("accept")}>
            <Check className="mr-1 h-4 w-4" /> Accept quotation
          </Button>
          <Button variant="outline" onClick={() => setAction("reject")}>
            <X className="mr-1 h-4 w-4" /> Decline
          </Button>
        </div>
      )}

      <PortalLineItemsCard items={items} currency={cur} />

      <Card className="ml-auto w-full max-w-sm">
        <CardContent className="space-y-2 pt-6 text-sm">
          <Row label="Subtotal" value={money(q.subtotal, cur)} />
          <Row label={`Tax (${q.taxRate ?? 0}%)`} value={money(q.taxAmount, cur)} />
          <Row label="Discount" value={money(q.discount, cur)} />
          <div className="border-t border-border pt-2">
            <Row label="Total" value={money(q.total, cur)} bold />
          </div>
        </CardContent>
      </Card>

      {q.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">Notes</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm text-muted-foreground">
            {q.notes}
          </CardContent>
        </Card>
      )}

      <AlertDialog open={!!action} onOpenChange={(o) => !o && setAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {action === "accept" ? "Accept this quotation?" : "Decline this quotation?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {action === "accept"
                ? `Accepting ${q.quoteNumber} lets our team start the work.`
                : `Declining ${q.quoteNumber} tells our team you won't be proceeding.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={respond.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (action) respond.mutate(action);
              }}
              disabled={respond.isPending}
            >
              {respond.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {action === "accept" ? "Accept" : "Decline"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
