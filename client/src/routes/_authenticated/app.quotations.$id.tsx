import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { FolderPlus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/erp/data-page";
import {
  createRecord,
  getRecord,
  listRecords,
  updateRecord,
  useResourceList,
} from "@/features/records";
import { ApiError } from "@/lib/api-client";
import { money, shortDate, docNumber } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/quotations/$id")({
  head: () => ({
    meta: [
      { title: "Quotation — Tekrem" },
      { name: "description", content: "Quotation detail with line items and totals." },
    ],
  }),
  component: QuoteDetail,
});

function QuoteDetail() {
  const { id } = Route.useParams();

  const quote = useQuery({
    queryKey: ["records", "quotes", id],
    queryFn: () => getRecord("quotes", id),
  });

  const items = useResourceList("quote-items", {
    quoteId: id,
    sort: "position",
    order: "ASC",
    take: 1000,
  });

  const q = quote.data as any;
  const navigate = useNavigate();
  const toProject = async () => {
    try {
      const existing = await listRecords("projects", { quoteId: id, take: 1 });
      if (existing.data[0])
        return navigate({ to: "/app/projects/$id", params: { id: existing.data[0].id } });
      const created = await createRecord<{ id: string }>("projects", {
        name: q.title,
        code: docNumber("PRJ"),
        clientId: q.clientId,
        quoteId: id,
        contractValue: q.total,
        status: "planning",
        priority: "medium",
        progress: 0,
      });
      if (q.status !== "accepted") await updateRecord("quotes", id, { status: "accepted" });
      toast.success("Project created from quotation");
      navigate({ to: "/app/projects/$id", params: { id: created.id } });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not create project");
    }
  };

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/app/quotations">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to quotations
        </Link>
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {q?.title ?? "Quotation"}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {q?.quoteNumber} · issued {shortDate(q?.issueDate)} · valid until{" "}
            {shortDate(q?.validUntil)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={q?.status} />
          {q && (
            <Button size="sm" onClick={toProject}>
              <FolderPlus className="mr-1 h-4 w-4" />
              Turn into project
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Line items</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit price</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(items.data?.data ?? []).map((it: any) => (
                <TableRow key={it.id}>
                  <TableCell>{it.description}</TableCell>
                  <TableCell className="text-right">{it.quantity}</TableCell>
                  <TableCell className="text-right">{money(it.unitPrice, q?.currency)}</TableCell>
                  <TableCell className="text-right">{money(it.lineTotal, q?.currency)}</TableCell>
                </TableRow>
              ))}
              {items.data?.data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">
                    No line items on this quotation yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="space-y-2 p-4 md:hidden">
            {(items.data?.data ?? []).map((it: any) => (
              <div key={it.id} className="rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm">{it.description}</p>
                  <span className="shrink-0 text-sm font-medium">
                    {money(it.lineTotal, q?.currency)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {it.quantity} × {money(it.unitPrice, q?.currency)}
                </p>
              </div>
            ))}
            {items.data?.data.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No line items on this quotation yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="ml-auto w-full max-w-sm">
        <CardContent className="space-y-2 pt-6 text-sm">
          <Row label="Subtotal" value={money(q?.subtotal, q?.currency)} />
          <Row label={`Tax (${q?.taxRate ?? 0}%)`} value={money(q?.taxAmount, q?.currency)} />
          <Row label="Discount" value={money(q?.discount, q?.currency)} />
          <div className="border-t border-border pt-2">
            <Row label="Total" value={money(q?.total, q?.currency)} bold />
          </div>
        </CardContent>
      </Card>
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
