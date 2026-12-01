import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { createRecord, getRecord, useResourceList } from "@/features/records";
import { ApiError } from "@/lib/api-client";
import { humanize, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/inventory/$id")({
  head: () => ({
    meta: [
      { title: "Stock item — Tekrem" },
      {
        name: "description",
        content: "Stock on hand and full auditable movement history for this inventory item.",
      },
      { property: "og:title", content: "Stock item — Tekrem" },
      { property: "og:description", content: "Stock on hand and auditable movement history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ItemDetail,
});

const TYPES = ["in", "out", "adjustment", "waste"];

function ItemDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, any>>({
    movementType: "in",
    quantity: "",
    reference: "",
    notes: "",
  });

  const item = useQuery({
    queryKey: ["records", "inventory-items", id],
    queryFn: () => getRecord("inventory-items", id),
  });

  const movements = useResourceList("stock-movements", {
    inventoryItemId: id,
    sort: "createdAt",
    order: "DESC",
    take: 1000,
  });

  const record = useMutation({
    mutationFn: () => {
      const qty = Number(form.quantity || 0);
      if (!qty) throw new ApiError(422, "Enter a quantity");
      return createRecord("stock-movements", {
        inventoryItemId: id,
        movementType: form.movementType,
        quantity: qty,
        reference: form.reference || null,
        notes: form.notes || null,
      });
    },
    onSuccess: () => {
      toast.success("Movement recorded");
      setForm({ movementType: "in", quantity: "", reference: "", notes: "" });
      qc.invalidateQueries();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof ApiError ? error.message : "Could not record movement"),
  });

  const it = item.data as any;
  const movementRows = (movements.data?.data ?? []) as any[];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/app/inventory">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to inventory
        </Link>
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {it?.name ?? "Stock item"}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {it?.sku} · {it?.category ?? "uncategorised"} · {it?.location ?? "no location"}
          </p>
        </div>
        <div className="text-right">
          <div className="font-display text-3xl font-bold">
            {Number(it?.quantity ?? 0)}{" "}
            <span className="text-base text-muted-foreground">{it?.unit}</span>
          </div>
          {it && Number(it.quantity) <= Number(it.reorderLevel) && (
            <Badge
              variant="outline"
              className="border-destructive/30 bg-destructive/15 text-[10px] text-destructive"
            >
              Below reorder level
            </Badge>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Record a movement</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid grid-cols-1 gap-4 sm:grid-cols-5"
            onSubmit={(e) => {
              e.preventDefault();
              record.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={form.movementType}
                onValueChange={(v) => setForm({ ...form, movementType: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {humanize(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Quantity</Label>
              <Input
                type="number"
                step="any"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Reference</Label>
              <Input
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={record.isPending}>
                {record.isPending ? (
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

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Movement history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movementRows.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-xs">{shortDate(m.createdAt)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">
                      {humanize(m.movementType)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {["out", "waste"].includes(m.movementType) ? "−" : "+"}
                    {Number(m.quantity)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{m.reference ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{m.notes ?? "—"}</TableCell>
                </TableRow>
              ))}
              {!movements.isLoading && movementRows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No movements recorded for this item yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="space-y-2 p-4 md:hidden">
            {movementRows.map((m) => (
              <div key={m.id} className="rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <Badge variant="outline" className="text-[10px]">
                    {humanize(m.movementType)}
                  </Badge>
                  <span className="font-mono text-sm font-medium">
                    {["out", "waste"].includes(m.movementType) ? "−" : "+"}
                    {Number(m.quantity)}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {shortDate(m.createdAt)}
                  {m.reference ? ` · ${m.reference}` : ""}
                </p>
                {m.notes && <p className="mt-1 text-sm text-muted-foreground">{m.notes}</p>}
              </div>
            ))}
            {!movements.isLoading && movementRows.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No movements recorded for this item yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="ml-auto w-full max-w-sm">
        <CardContent className="space-y-2 pt-6 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Unit cost</span>
            <span className="font-mono text-xs">{money(it?.unitCost)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Stock value</span>
            <span className="font-display text-lg font-bold">
              {money(Number(it?.unitCost ?? 0) * Number(it?.quantity ?? 0))}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
