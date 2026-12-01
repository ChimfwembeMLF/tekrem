import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/data-page";
import { LineItems } from "@/components/erp/line-items";
import { getRecord, updateRecord } from "@/features/records";
import { ApiError } from "@/lib/api-client";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/procurement/$id")({
  head: () => ({
    meta: [
      { title: "Purchase order — Tekrem" },
      { name: "description", content: "Purchase order line items, approval and goods receiving." },
      { property: "og:title", content: "Purchase order — Tekrem" },
      {
        property: "og:description",
        content: "Purchase order line items, approval and goods receiving.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PurchaseOrderDetail,
});

function PurchaseOrderDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const po = useQuery({
    queryKey: ["records", "purchase-orders", id],
    queryFn: () => getRecord("purchase-orders", id, { include: ["supplier"] }),
  });

  const setStatus = useMutation({
    mutationFn: (status: string) => updateRecord("purchase-orders", id, { status }),
    onSuccess: (_d, status) => {
      toast.success(
        status === "received"
          ? "Received — inventory levels updated"
          : `Purchase order marked ${status}`,
      );
      qc.invalidateQueries();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof ApiError ? error.message : "Could not update purchase order"),
  });

  const p = po.data as any;
  const received = p?.status === "received";

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/app/procurement">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to procurement
        </Link>
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {p?.poNumber ?? "Purchase order"}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {p?.supplier?.name ?? "No supplier"} · ordered {shortDate(p?.orderDate)} · expected{" "}
            {shortDate(p?.expectedDate)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={p?.status} />
          {p && p.status === "draft" && (
            <Button size="sm" variant="outline" onClick={() => setStatus.mutate("sent")}>
              <Send className="mr-1 h-4 w-4" /> Send to supplier
            </Button>
          )}
          {p && !received && p.status !== "cancelled" && (
            <>
              <Button
                size="sm"
                onClick={() => setStatus.mutate("received")}
                disabled={setStatus.isPending}
              >
                <CheckCircle2 className="mr-1 h-4 w-4" /> Receive goods
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => setStatus.mutate("cancelled")}
              >
                <XCircle className="mr-1 h-4 w-4" /> Cancel
              </Button>
            </>
          )}
        </div>
      </div>

      {received && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          Goods received — stock receipts were posted to inventory for every linked stock item.
        </div>
      )}

      <LineItems
        resource="purchase-order-items"
        parentKey="purchaseOrderId"
        parentId={id}
        priceColumn="unitCost"
        currency={p?.currency ?? "ZMW"}
        itemPicker
        readOnly={received || p?.status === "cancelled"}
      />

      <Card className="ml-auto w-full max-w-sm">
        <CardContent className="space-y-2 pt-6 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Order total</span>
            <span className="font-display text-lg font-bold">{money(p?.total, p?.currency)}</span>
          </div>
          {p?.notes && <p className="pt-2 text-xs text-muted-foreground">{p.notes}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
