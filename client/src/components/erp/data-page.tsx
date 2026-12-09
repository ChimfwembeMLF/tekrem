import { useMemo, useState, type ReactNode } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Archive,
  ArchiveRestore,
  ArrowLeft,
} from "lucide-react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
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
import { Combobox } from "@/components/ui/combobox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { humanize, toneFor } from "@/lib/erp";
import { ApiError } from "@/lib/api-client";
import {
  isArchivable,
  useLookup as useResourceLookup,
  useResourceList,
  useResourceMutations,
  validateFields,
  type ResourceKey,
} from "@/features/records";

/** A record row with camelCase columns (api-conventions.md). */
export type Row = Record<string, any>;

export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "textarea" | "date" | "select" | "switch" | "email";
  options?: string[];
  /** Linked record picker: `resource` is a registry key, `label` the column to display. */
  ref?: { resource: ResourceKey; label: string };
  required?: boolean;
  full?: boolean;
  /** Optional section heading to group this field under in the form. */
  section?: string;
  /** Optional helper text shown under the control. */
  hint?: string;
};

export type Column = {
  key: string;
  label: string;
  render?: (row: Row, lookups: Record<string, Row[]>) => ReactNode;
  align?: "right";
};

/** Re-exported so routes keep importing lookups from the DataPage module. */
export const useLookup = (resource: ResourceKey, labelCol: string, enabled = true) =>
  useResourceLookup(resource, labelCol, enabled);

export function StatusBadge({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge variant="outline" className={`text-[10px] font-medium ${toneFor(value)}`}>
      {humanize(value)}
    </Badge>
  );
}

/** Looks up a related record's label from the lookups map, keyed by resource key. */
export function refName(
  lookups: Record<string, Row[]>,
  resource: ResourceKey,
  id: string | null,
  labelCol: string,
) {
  if (!id) return "—";
  return lookups[resource]?.find((r) => r.id === id)?.[labelCol] ?? "—";
}

const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong";

type Props = {
  resource: ResourceKey;
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  columns: Column[];
  fields: Field[];
  searchKeys?: string[];
  orderBy?: { column: string; ascending?: boolean };
  defaults?: () => Row;
  actions?: (row: Row) => ReactNode;
  headerExtra?: ReactNode;
  emptyLabel?: string;
  /** Live preview/computed summary rendered below the form fields from the current values. */
  preview?: (form: Row) => ReactNode;
  /** Optional client-side predicate applied to the fetched rows before they are displayed. */
  filter?: (row: Row) => boolean;
};

export function DataPage({
  resource,
  title,
  description,
  icon: Icon,
  columns,
  fields,
  orderBy = { column: "createdAt", ascending: false },
  defaults,
  actions,
  headerExtra,
  emptyLabel = "Nothing here yet.",
  preview,
  filter,
}: Props) {
  const [q, setQ] = useState("");
  const archivable = isArchivable(resource);
  const [showArchived, setShowArchived] = useState(false);
  const search = useSearch({ strict: false }) as Row;
  const navigate = useNavigate();
  const formId: string | null = search.form === resource ? (search.id ?? null) : null;
  const open = !!formId;
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Row>({});
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const go = (id: string | null) =>
    (navigate as any)({
      to: ".",
      search: (p: Row) => {
        const n = { ...p };
        delete n.form;
        delete n.id;
        return id ? { ...n, form: resource, id } : n;
      },
    });
  const setOpen = (v: boolean) => {
    if (!v) go(null);
  };
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const refFields = fields.filter((f) => f.ref);
  const lookupQueries = refFields.map((f) => ({
    key: f.ref!.resource,
    label: f.ref!.label,
    // eslint-disable-next-line react-hooks/rules-of-hooks
    query: useResourceLookup(f.ref!.resource, f.ref!.label),
  }));
  const lookups = useMemo(() => {
    const o: Record<string, Row[]> = {};
    lookupQueries.forEach((l) => (o[l.key] = l.query.data ?? []));
    return o;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupQueries.map((l) => l.query.data).join("|")]);

  const list = useResourceList(resource, {
    q: q.trim() || undefined,
    sort: orderBy.column,
    order: orderBy.ascending ? "ASC" : "DESC",
    archived: archivable ? (showArchived ? "true" : "false") : undefined,
    take: 1000,
  });
  const rows: Row[] = list.data?.data ?? [];
  // `rows` stays the full fetched set (used for id lookups when editing/deleting); only the
  // displayed list is narrowed by the optional filter.
  const visibleRows: Row[] = filter ? rows.filter(filter) : rows;

  const { create, update, archive, restore, remove } = useResourceMutations(resource);
  const saving = create.isPending || update.isPending;

  const buildPayload = (): Record<string, unknown> => {
    const payload: Record<string, unknown> = { ...(editing ? {} : (defaults?.() ?? {})) };
    for (const f of fields) {
      const raw = form[f.name];
      if (f.type === "switch") {
        payload[f.name] = !!raw;
        continue;
      }
      if (raw === "" || raw === undefined || raw === null) continue;
      payload[f.name] = f.type === "number" ? Number(raw) : raw;
    }
    return payload;
  };

  const closeForm = () => {
    setOpen(false);
    setEditing(null);
    setLoadedFor(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFields(fields, form);
    if (!check.ok) {
      toast.error(check.errors[0]);
      return;
    }
    const body = buildPayload();
    const handlers = {
      onSuccess: () => {
        toast.success(editing ? "Saved" : "Created");
        closeForm();
      },
      onError: (error: unknown) => toast.error(errorMessage(error)),
    };
    if (editing) update.mutate({ id: editing.id, body }, handlers);
    else create.mutate(body, handlers);
  };

  const runDelete = (id: string) => {
    const row = rows.find((r) => r.id === id) ?? (editing?.id === id ? editing : null);
    const handlers = (verb: string) => ({
      onSuccess: () => toast.success(verb),
      onError: (error: unknown) => toast.error(errorMessage(error)),
    });
    if (!archivable) remove.mutate(id, handlers("Deleted"));
    else if (row?.archivedAt) restore.mutate(id, handlers("Restored"));
    else archive.mutate(id, handlers("Archived"));
  };

  const openCreate = () => go("new");
  const openEdit = (row: Row) => go(row.id);
  if (formId && loadedFor !== formId) {
    if (formId === "new") {
      const init: Row = {};
      fields.forEach((f) => (init[f.name] = f.type === "switch" ? true : ""));
      setForm(init);
      setEditing(null);
      setLoadedFor(formId);
    } else {
      const row = rows.find((r) => r.id === formId);
      if (row) {
        const init: Row = {};
        fields.forEach((f) => (init[f.name] = row[f.name] ?? (f.type === "switch" ? false : "")));
        setForm(init);
        setEditing(row);
        setLoadedFor(formId);
      }
    }
  }
  if (!formId && loadedFor) setLoadedFor(null);
  const singular = title.replace(/s$/, "");

  if (search.form && search.form !== resource) return null;

  if (open) {
    const ready = loadedFor === formId;

    const sectionOrder: string[] = [];
    const sectionMap = new Map<string, Field[]>();
    for (const f of fields) {
      const key = f.section ?? "";
      if (!sectionMap.has(key)) {
        sectionMap.set(key, []);
        sectionOrder.push(key);
      }
      sectionMap.get(key)!.push(f);
    }
    const formSections = sectionOrder.map((name) => ({ name, items: sectionMap.get(name)! }));

    const renderField = (f: Field) => (
      <div key={f.name} className={`space-y-1.5 ${f.full ? "sm:col-span-2" : ""}`}>
        <Label
          htmlFor={f.name}
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          {f.label}
          {f.required && <span className="text-primary-glow"> *</span>}
        </Label>
        {f.ref ? (
          <Combobox
            id={f.name}
            allowClear
            options={(lookups[f.ref.resource] ?? []).map((o) => ({
              value: o.id,
              label: String(o[f.ref!.label] ?? o.id),
            }))}
            value={form[f.name] ?? ""}
            onChange={(v) => setForm({ ...form, [f.name]: v })}
          />
        ) : f.type === "select" ? (
          <Combobox
            id={f.name}
            allowClear={!f.required}
            options={(f.options ?? []).map((o) => ({ value: o, label: humanize(o) }))}
            value={form[f.name] ?? ""}
            onChange={(v) => setForm({ ...form, [f.name]: v })}
          />
        ) : f.type === "textarea" ? (
          <Textarea
            id={f.name}
            value={form[f.name] ?? ""}
            onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
            rows={3}
          />
        ) : f.type === "switch" ? (
          <div className="flex h-11 items-center">
            <Switch
              id={f.name}
              checked={!!form[f.name]}
              onCheckedChange={(v) => setForm({ ...form, [f.name]: v })}
            />
          </div>
        ) : (
          <Input
            id={f.name}
            type={
              f.type === "number"
                ? "number"
                : f.type === "date"
                  ? "date"
                  : f.type === "email"
                    ? "email"
                    : "text"
            }
            step={f.type === "number" ? "any" : undefined}
            required={f.required}
            value={form[f.name] ?? ""}
            onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
          />
        )}
        {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
      </div>
    );

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <Button variant="ghost" size="sm" className="-ml-2 mb-2" onClick={() => setOpen(false)}>
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to {title}
          </Button>
          <h1 className="flex items-center gap-3 font-display text-3xl font-semibold tracking-tight">
            {Icon && (
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
            )}
            {editing ? `Edit ${singular.toLowerCase()}` : `New ${singular.toLowerCase()}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            {editing?.archivedAt ? "This record is archived. " : ""}Fill in the details below and
            save.
          </p>
        </div>
        {!ready ? (
          list.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                This record could not be found.
              </CardContent>
            </Card>
          )
        ) : (
          <Card>
            <CardContent className="p-6 md:p-8">
              <form
                className="space-y-8 [&_input]:h-11 [&_input]:rounded-xl [&_textarea]:rounded-xl"
                onSubmit={onSubmit}
              >
                {formSections.map((sec) => (
                  <div key={sec.name || "_default"} className="space-y-5">
                    {sec.name && (
                      <div className="flex items-center gap-3">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-primary-glow">
                          {sec.name}
                        </h3>
                        <span className="h-px flex-1 bg-border" />
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                      {sec.items.map(renderField)}
                    </div>
                  </div>
                ))}
                {preview && (
                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm">
                    {preview(form)}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-5">
                  <div>
                    {editing && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDeleteId(editing.id)}
                      >
                        {archivable ? (
                          editing.archivedAt ? (
                            <>
                              <ArchiveRestore className="mr-1 h-4 w-4" />
                              Restore
                            </>
                          ) : (
                            <>
                              <Archive className="mr-1 h-4 w-4" />
                              Archive
                            </>
                          )
                        ) : (
                          <>
                            <Trash2 className="mr-1 h-4 w-4" />
                            Delete
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" size="lg" disabled={saving}>
                      {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                      {editing ? "Save changes" : "Create"}
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
        <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {archivable
                  ? rows.find((r) => r.id === deleteId)?.archivedAt
                    ? "Restore this record?"
                    : "Archive this record?"
                  : "Delete this record?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {archivable
                  ? "Archived records are hidden from lists and can be restored at any time."
                  : "This cannot be undone."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteId) runDelete(deleteId);
                  setDeleteId(null);
                  if (open && archivable) setOpen(false);
                }}
              >
                Confirm
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-glow">
            {Icon && (
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-3.5 w-3.5" />
              </span>
            )}
            {list.data
              ? `${visibleRows.length} ${visibleRows.length === 1 ? "record" : "records"}`
              : "Loading"}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 rounded-full border border-border/80 bg-card p-1.5 shadow-elegant sm:w-auto">
          {headerExtra}
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search…"
              className="w-full rounded-full border-transparent bg-muted pl-9 sm:w-48"
            />
          </div>
          {archivable && (
            <Button
              variant={showArchived ? "secondary" : "ghost"}
              onClick={() => setShowArchived(!showArchived)}
            >
              <Archive className="mr-1 h-4 w-4" /> {showArchived ? "Showing archived" : "Archived"}
            </Button>
          )}
          <Button onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" /> New
          </Button>
        </div>
      </div>

      <Card className="hidden overflow-hidden md:block">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((c) => (
                  <TableHead key={c.key} className={c.align === "right" ? "text-right" : ""}>
                    {c.label}
                  </TableHead>
                ))}
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isLoading &&
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {columns.map((c) => (
                      <TableCell key={c.key}>
                        <Skeleton className="h-4 w-24" />
                      </TableCell>
                    ))}
                    <TableCell />
                  </TableRow>
                ))}
              {visibleRows.map((row) => (
                <TableRow key={row.id}>
                  {columns.map((c) => (
                    <TableCell key={c.key} className={c.align === "right" ? "text-right" : ""}>
                      {c.render ? c.render(row, lookups) : (row[c.key] ?? "—")}
                    </TableCell>
                  ))}
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {actions?.(row)}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => openEdit(row)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive"
                        onClick={() => setDeleteId(row.id)}
                      >
                        {!archivable ? (
                          <Trash2 className="h-3.5 w-3.5" />
                        ) : row.archivedAt ? (
                          <ArchiveRestore className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!list.isLoading && visibleRows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={columns.length + 1}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    {emptyLabel}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Mobile card list (tables are desktop-only) */}
      <div className="space-y-3 md:hidden">
        {list.isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="mt-3 h-4 w-full" />
            </Card>
          ))}
        {visibleRows.map((row) => (
          <Card key={row.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                className="min-w-0 flex-1 text-left font-medium"
                onClick={() => openEdit(row)}
              >
                {columns[0].render ? columns[0].render(row, lookups) : (row[columns[0].key] ?? "—")}
              </button>
              <div className="flex shrink-0 items-center gap-1">
                {actions?.(row)}
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => openEdit(row)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive"
                  onClick={() => setDeleteId(row.id)}
                >
                  {!archivable ? (
                    <Trash2 className="h-3.5 w-3.5" />
                  ) : row.archivedAt ? (
                    <ArchiveRestore className="h-3.5 w-3.5" />
                  ) : (
                    <Archive className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>
            {columns.length > 1 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                {columns.slice(1).map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {c.label}
                    </dt>
                    <dd className="text-sm">
                      {c.render ? c.render(row, lookups) : (row[c.key] ?? "—")}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>
        ))}
        {!list.isLoading && visibleRows.length === 0 && (
          <Card className="p-8 text-center text-sm text-muted-foreground">{emptyLabel}</Card>
        )}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {archivable
                ? rows.find((r) => r.id === deleteId)?.archivedAt
                  ? "Restore this record?"
                  : "Archive this record?"
                : "Delete this record?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {archivable
                ? "Archived records are hidden from lists and can be restored at any time."
                : "This cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteId) runDelete(deleteId);
                setDeleteId(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
