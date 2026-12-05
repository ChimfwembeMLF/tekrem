import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Loader2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { money } from "@/lib/erp";
import { ApiError } from "@/lib/api-client";
import { useResourceList, useResourceMutations, type ResourceKey } from "@/features/records";

type Props = {
  /** child resource key, e.g. `invoice-items` */
  resource: ResourceKey;
  /** FK column (camelCase) pointing at the parent, e.g. `invoiceId` */
  parentKey: string;
  parentId: string;
  /** price column name */
  priceColumn: "unitPrice" | "unitCost";
  currency?: string;
  title?: string;
  /** optional inventory item picker (procurement) */
  itemPicker?: boolean;
  /** show position ordering (quotes/invoices) */
  positioned?: boolean;
  readOnly?: boolean;
};

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback;

export function LineItems({
  resource,
  parentKey,
  parentId,
  priceColumn,
  currency = "ZMW",
  title = "Line items",
  itemPicker,
  positioned,
  readOnly,
}: Props) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Record<string, any>>({ description: "", quantity: "1", price: "" });

  const items = useResourceList(resource, {
    [parentKey]: parentId,
    sort: positioned ? "position" : "createdAt",
    order: "ASC",
    take: 1000,
  });
  const rows = items.data?.data ?? [];

  const inventory = useResourceList("inventory-items", {
    fields: ["id", "name", "sku", "unitCost", "unit"],
    sort: "name",
    order: "ASC",
    take: 1000,
  });
  const inventoryRows = (itemPicker ? inventory.data?.data : undefined) ?? [];

  const { create, remove, update } = useResourceMutations(resource);

  const refreshAll = () => queryClient.invalidateQueries();

  // In-row inline editing of an existing line item.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<Record<string, any>>({});

  const startEdit = (it: any) => {
    setEditingId(it.id);
    setEdit({
      description: it.description ?? "",
      quantity: String(it.quantity ?? ""),
      price: String(it[priceColumn] ?? ""),
    });
  };
  const cancelEdit = () => {
    setEditingId(null);
    setEdit({});
  };
  const editLineTotal = Number((Number(edit.quantity || 0) * Number(edit.price || 0)).toFixed(2));
  const saveEdit = (id: string) => {
    if (!edit.description?.trim()) return toast.error("Add a description");
    update.mutate(
      {
        id,
        body: {
          description: edit.description,
          quantity: Number(edit.quantity || 0),
          [priceColumn]: Number(edit.price || 0),
          lineTotal: editLineTotal,
        },
      },
      {
        onSuccess: () => {
          cancelEdit();
          refreshAll();
          toast.success("Line item updated");
        },
        onError: (error) => toast.error(errorMessage(error, "Could not update line item")),
      },
    );
  };

  const onAdd = () => {
    const quantity = Number(draft.quantity || 0);
    const price = Number(draft.price || 0);
    const body: Record<string, any> = {
      [parentKey]: parentId,
      description: draft.description,
      quantity,
      [priceColumn]: price,
      lineTotal: Number((quantity * price).toFixed(2)),
    };
    if (itemPicker) body.inventoryItemId = draft.inventoryItemId || null;
    if (positioned) body.position = rows.length + 1;
    create.mutate(body, {
      onSuccess: () => {
        setDraft({ description: "", quantity: "1", price: "" });
        refreshAll();
        toast.success("Line item added");
      },
      onError: (error) => toast.error(errorMessage(error, "Could not add line item")),
    });
  };

  const onRemove = (id: string) =>
    remove.mutate(id, {
      onSuccess: () => {
        refreshAll();
        toast.success("Line item removed");
      },
      onError: (error) => toast.error(errorMessage(error, "Could not remove line item")),
    });

  const total = rows.reduce((s: number, i: any) => s + Number(i.lineTotal ?? 0), 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-display text-lg">{title}</CardTitle>
        <span className="font-mono text-xs text-muted-foreground">{money(total, currency)}</span>
      </CardHeader>
      <CardContent className="p-0">
        <Table className="hidden md:table">
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">{priceColumn === "unitCost" ? "Unit cost" : "Unit price"}</TableHead>
              <TableHead className="text-right">Total</TableHead>
              {!readOnly && <TableHead className="w-12" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((it: any) =>
              editingId === it.id ? (
                <TableRow key={it.id}>
                  <TableCell>
                    <Input
                      value={edit.description ?? ""}
                      onChange={(e) => setEdit({ ...edit, description: e.target.value })}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      className="ml-auto w-20 text-right"
                      type="number"
                      step="any"
                      value={edit.quantity ?? ""}
                      onChange={(e) => setEdit({ ...edit, quantity: e.target.value })}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      className="ml-auto w-28 text-right"
                      type="number"
                      step="any"
                      value={edit.price ?? ""}
                      onChange={(e) => setEdit({ ...edit, price: e.target.value })}
                    />
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {money(editLineTotal, currency)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-emerald-500"
                        disabled={update.isPending}
                        onClick={() => saveEdit(it.id)}
                      >
                        {update.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={cancelEdit}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow
                  key={it.id}
                  className={!readOnly ? "cursor-pointer" : undefined}
                  title={!readOnly ? "Double-tap to edit" : undefined}
                  onDoubleClick={!readOnly ? () => startEdit(it) : undefined}
                >
                  <TableCell>{it.description}</TableCell>
                  <TableCell className="text-right">{it.quantity}</TableCell>
                  <TableCell className="text-right">{money(it[priceColumn], currency)}</TableCell>
                  <TableCell className="text-right">{money(it.lineTotal, currency)}</TableCell>
                  {!readOnly && (
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive"
                        onClick={() => onRemove(it.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ),
            )}
            {!items.isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={readOnly ? 4 : 5} className="py-8 text-center text-sm text-muted-foreground">
                  No line items yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <div className="space-y-2 p-4 md:hidden">
          {rows.map((it: any) =>
            editingId === it.id ? (
              <div key={it.id} className="space-y-2 rounded-xl border border-primary/40 p-3">
                <Input
                  placeholder="Description"
                  value={edit.description ?? ""}
                  onChange={(e) => setEdit({ ...edit, description: e.target.value })}
                />
                <div className="flex gap-2">
                  <Input
                    className="w-24"
                    type="number"
                    step="any"
                    placeholder="Qty"
                    value={edit.quantity ?? ""}
                    onChange={(e) => setEdit({ ...edit, quantity: e.target.value })}
                  />
                  <Input
                    className="flex-1"
                    type="number"
                    step="any"
                    placeholder="Price"
                    value={edit.price ?? ""}
                    onChange={(e) => setEdit({ ...edit, price: e.target.value })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">{money(editLineTotal, currency)}</span>
                  <div className="flex gap-2">
                    <Button size="sm" disabled={update.isPending} onClick={() => saveEdit(it.id)}>
                      {update.isPending ? (
                        <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1 h-3.5 w-3.5" />
                      )}
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={cancelEdit}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                key={it.id}
                className="rounded-xl border border-border p-3"
                title={!readOnly ? "Double-tap to edit" : undefined}
                onDoubleClick={!readOnly ? () => startEdit(it) : undefined}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm">{it.description}</p>
                  {!readOnly && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 shrink-0 text-destructive"
                      onClick={() => onRemove(it.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                  <span>
                    {it.quantity} × {money(it[priceColumn], currency)}
                  </span>
                  <span className="font-medium text-foreground">
                    {money(it.lineTotal, currency)}
                  </span>
                </div>
              </div>
            ),
          )}
          {!items.isLoading && rows.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">No line items yet.</p>
          )}
        </div>

        {!readOnly && (
          <form
            className="flex flex-wrap items-end gap-2 border-t border-border p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.description?.trim()) return toast.error("Add a description");
              onAdd();
            }}
          >
            {itemPicker && (
              <Select
                value={draft.inventoryItemId ?? ""}
                onValueChange={(v) => {
                  const item = inventoryRows.find((i: any) => i.id === v) as any;
                  setDraft({
                    ...draft,
                    inventoryItemId: v,
                    description: item?.name ?? draft.description,
                    price: item?.unitCost ?? draft.price,
                  });
                }}
              >
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Stock item (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {inventoryRows.map((i: any) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.sku} · {i.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Input
              className="min-w-48 flex-1"
              placeholder="Description"
              value={draft.description ?? ""}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
            <Input
              className="w-24"
              type="number"
              step="any"
              placeholder="Qty"
              value={draft.quantity ?? ""}
              onChange={(e) => setDraft({ ...draft, quantity: e.target.value })}
            />
            <Input
              className="w-32"
              type="number"
              step="any"
              placeholder="Price"
              value={draft.price ?? ""}
              onChange={(e) => setDraft({ ...draft, price: e.target.value })}
            />
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Plus className="mr-1 h-4 w-4" />}
              Add
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
