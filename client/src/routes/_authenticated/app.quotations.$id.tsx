import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Download, FileText, FolderPlus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { StatusBadge } from "@/components/erp/data-page";
import { LineItems } from "@/components/erp/line-items";
import {
  createRecord,
  getRecord,
  listRecords,
  updateRecord,
  useResourceList,
  useResourceMutations,
} from "@/features/records";
import { useOrganization } from "@/features/organization";
import { ApiError, apiClient } from "@/lib/api-client";
import { printTekremDocument } from "@/lib/documents";
import { humanize, money, shortDate } from "@/lib/erp";

const STATUSES = ["draft", "sent", "accepted", "rejected", "expired"];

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
  const navigate = useNavigate();

  const quote = useQuery({
    queryKey: ["records", "quotes", id],
    queryFn: () => getRecord("quotes", id),
  });

  const q = quote.data as any;
  const locked = ["accepted", "rejected", "expired"].includes(q?.status);

  const { update } = useResourceMutations("quotes");
  const save = (patch: Record<string, any>) =>
    update.mutate(
      { id, body: patch },
      { onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not save change") },
    );

  const clients = useResourceList("clients", {
    fields: ["id", "name"],
    sort: "name",
    order: "ASC",
    take: 1000,
  });
  const clientOptions = (clients.data?.data ?? []).map((c: any) => ({
    value: c.id,
    label: c.name,
  }));
  const clientName = clientOptions.find((o) => o.value === q?.clientId)?.label ?? "Unassigned";

  const { data: org } = useOrganization();

  const downloadPdf = async () => {
    if (!q) return;
    try {
      const items = await listRecords("quote-items", {
        quoteId: id,
        sort: "position",
        order: "ASC",
        take: 1000,
      });
      printTekremDocument({
        kind: "quotation",
        org,
        number: q.quoteNumber,
        date: q.issueDate,
        validUntil: q.validUntil,
        clientName: q.clientId ? clientName : null,
        items: (items.data ?? []).map((it: any) => ({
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
        currency: q.currency,
        notes: q.notes,
      });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not prepare the document");
    }
  };

  const toProject = async () => {
    try {
      const existing = await listRecords("projects", { quoteId: id, take: 1 });
      if (existing.data[0])
        return navigate({ to: "/app/projects/$id", params: { id: existing.data[0].id } });
      const created = await createRecord<{ id: string }>("projects", {
        name: q.title,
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

  const toInvoice = async () => {
    try {
      const existing = await listRecords("invoices", { quoteId: id, take: 1 });
      if (existing.data[0])
        return navigate({ to: "/app/finance/invoices/$id", params: { id: existing.data[0].id } });
      const created = await apiClient.post<{ id: string }>(`/invoices/from-quote/${id}`);
      toast.success("Invoice created from quotation");
      navigate({ to: "/app/finance/invoices/$id", params: { id: created.id } });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not create invoice");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/app/quotations">
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to quotations
          </Link>
        </Button>
        <span className="text-xs text-muted-foreground">Double-tap any field to edit</span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <InlineText
            value={q?.title ?? ""}
            onSave={(v) => v.trim() && save({ title: v.trim() })}
            className="font-display text-3xl font-bold tracking-tight"
            placeholder="Untitled quotation"
          />
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-xs text-muted-foreground">
            <span>{q?.quoteNumber}</span>
            <span>· issued</span>
            <InlineText
              value={(q?.issueDate ?? "").slice(0, 10)}
              type="date"
              display={() => shortDate(q?.issueDate)}
              onSave={(v) => v && save({ issueDate: v })}
            />
            <span>· valid until</span>
            <InlineText
              value={(q?.validUntil ?? "").slice(0, 10)}
              type="date"
              display={() => shortDate(q?.validUntil)}
              onSave={(v) => save({ validUntil: v || null })}
            />
            <span>· for</span>
            <InlineChoice
              value={q?.clientId ?? ""}
              options={clientOptions}
              onSave={(v) => save({ clientId: v || null })}
            >
              {clientName}
            </InlineChoice>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <InlineChoice
            value={q?.status ?? "draft"}
            options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
            onSave={(v) => save({ status: v })}
          >
            <StatusBadge value={q?.status} />
          </InlineChoice>
          {q && (
            <Button size="sm" variant="outline" onClick={downloadPdf}>
              <Download className="mr-1 h-4 w-4" />
              Download
            </Button>
          )}
          {q && q.status === "accepted" && (
            <Button size="sm" variant="outline" onClick={toInvoice}>
              <FileText className="mr-1 h-4 w-4" />
              Convert to invoice
            </Button>
          )}
          {q && (
            <Button size="sm" onClick={toProject}>
              <FolderPlus className="mr-1 h-4 w-4" />
              Turn into project
            </Button>
          )}
        </div>
      </div>

      <LineItems
        resource="quote-items"
        parentKey="quoteId"
        parentId={id}
        priceColumn="unitPrice"
        currency={q?.currency ?? "ZMW"}
        positioned
        readOnly={locked}
      />

      <Card className="ml-auto w-full max-w-sm">
        <CardContent className="space-y-2 pt-6 text-sm">
          <Row label="Subtotal" value={money(q?.subtotal, q?.currency)} />
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-muted-foreground">
              Tax (
              <InlineText
                value={String(q?.taxRate ?? "")}
                type="number"
                display={() => `${q?.taxRate ?? 0}`}
                onSave={(v) => save({ taxRate: Number(v || 0) })}
                className="font-mono text-xs"
              />
              %)
            </span>
            <span className="font-mono text-xs">{money(q?.taxAmount, q?.currency)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Discount</span>
            <InlineText
              value={String(q?.discount ?? "")}
              type="number"
              display={() => money(q?.discount, q?.currency)}
              onSave={(v) => save({ discount: Number(v || 0) })}
              className="font-mono text-xs"
            />
          </div>
          <div className="border-t border-border pt-2">
            <Row label="Total" value={money(q?.total, q?.currency)} bold />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <InlineText
            value={q?.notes ?? ""}
            multiline
            onSave={(v) => save({ notes: v || null })}
            className="whitespace-pre-wrap text-sm text-muted-foreground"
            placeholder="Double-tap to add notes"
          />
        </CardContent>
      </Card>
    </div>
  );
}

/** Double-tap a value to edit it in place. Enter / blur saves, Esc cancels. */
function InlineText({
  value,
  onSave,
  type = "text",
  className,
  placeholder,
  display,
  multiline,
}: {
  value: string;
  onSave: (v: string) => void;
  type?: "text" | "number" | "date";
  className?: string;
  placeholder?: string;
  display?: (v: string) => string;
  multiline?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);

  if (!editing) {
    const shown = display ? display(value) : value;
    return (
      <span
        className={`cursor-pointer rounded px-0.5 hover:bg-muted/60 ${className ?? ""} ${
          !shown ? "italic text-muted-foreground" : ""
        }`}
        title="Double-tap to edit"
        onDoubleClick={() => {
          setV(value);
          setEditing(true);
        }}
      >
        {shown || placeholder || "—"}
      </span>
    );
  }

  const commit = () => {
    setEditing(false);
    if (v !== value) onSave(v);
  };

  if (multiline) {
    return (
      <Textarea
        autoFocus
        rows={3}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Escape") setEditing(false);
        }}
      />
    );
  }

  return (
    <Input
      autoFocus
      type={type}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
        if (e.key === "Escape") setEditing(false);
      }}
      className={`inline-block h-8 w-auto min-w-24 ${className ?? ""}`}
    />
  );
}

/** Double-tap to pick from a list (status, client). */
function InlineChoice({
  value,
  options,
  onSave,
  children,
}: {
  value: string;
  options: { value: string; label: string }[];
  onSave: (v: string) => void;
  children: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  if (!editing) {
    return (
      <span
        className="cursor-pointer rounded hover:bg-muted/60"
        title="Double-tap to edit"
        onDoubleClick={() => setEditing(true)}
      >
        {children}
      </span>
    );
  }

  return (
    <span
      ref={wrap}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node)) setEditing(false);
      }}
    >
      <Combobox
        options={options}
        value={value}
        onChange={(v) => {
          setEditing(false);
          if (v !== value) onSave(v);
        }}
      />
    </span>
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
