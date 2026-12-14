import { useMemo, useState, type ComponentPropsWithoutRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { marked } from "marked";
import {
  ChevronRight,
  FileText,
  Plus,
  Trash2,
  Eye,
  Pencil,
  BookText,
  Download,
  FileCode2,
  FileType,
  FileDown,
  FileText as FileTextIcon,
  Sparkles,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Label } from "@/components/ui/label";
import { createRecord, deleteRecord, listRecords, updateRecord } from "@/features/records";
import { ApiError, apiClient } from "@/lib/api-client";
import { buildProjectDocx, type ProjectDocxMeta } from "@/lib/project-docx";

type Doc = {
  id: string;
  projectId: string;
  parentId: string | null;
  title: string;
  content: string | null;
  position: number;
};

type ByParent = Map<string | null, Doc[]>;

/** Markdown element styling (no typography plugin installed — map elements to Tailwind). */
const mdComponents = {
  h1: (p: ComponentPropsWithoutRef<"h1">) => (
    <h1 className="mb-2 mt-5 text-xl font-bold tracking-tight first:mt-0" {...p} />
  ),
  h2: (p: ComponentPropsWithoutRef<"h2">) => (
    <h2 className="mb-2 mt-5 text-lg font-semibold tracking-tight first:mt-0" {...p} />
  ),
  h3: (p: ComponentPropsWithoutRef<"h3">) => (
    <h3 className="mb-1 mt-4 text-base font-semibold" {...p} />
  ),
  p: (p: ComponentPropsWithoutRef<"p">) => <p className="my-2 leading-relaxed" {...p} />,
  ul: (p: ComponentPropsWithoutRef<"ul">) => (
    <ul className="my-2 list-disc space-y-1 pl-5" {...p} />
  ),
  ol: (p: ComponentPropsWithoutRef<"ol">) => (
    <ol className="my-2 list-decimal space-y-1 pl-5" {...p} />
  ),
  a: (p: ComponentPropsWithoutRef<"a">) => (
    <a
      className="text-primary underline underline-offset-2"
      target="_blank"
      rel="noreferrer"
      {...p}
    />
  ),
  blockquote: (p: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote
      className="my-2 border-l-2 border-border pl-3 italic text-muted-foreground"
      {...p}
    />
  ),
  code: (p: ComponentPropsWithoutRef<"code">) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]" {...p} />
  ),
  pre: (p: ComponentPropsWithoutRef<"pre">) => (
    <pre
      className="my-3 overflow-x-auto rounded-md bg-muted p-3 text-sm [&>code]:bg-transparent [&>code]:p-0"
      {...p}
    />
  ),
  table: (p: ComponentPropsWithoutRef<"table">) => (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-sm" {...p} />
    </div>
  ),
  th: (p: ComponentPropsWithoutRef<"th">) => (
    <th className="border border-border bg-muted/50 px-2 py-1 text-left font-medium" {...p} />
  ),
  td: (p: ComponentPropsWithoutRef<"td">) => (
    <td className="border border-border px-2 py-1" {...p} />
  ),
  hr: () => <hr className="my-4 border-border" />,
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";

/** Concatenate the whole page tree (depth-first) into one Markdown document. */
function buildMarkdown(byParent: ByParent, projectName: string, includeTitle = true): string {
  const out: string[] = includeTitle ? [`# ${projectName} — Documentation`] : [];
  const walk = (parentId: string | null, depth: number) => {
    for (const d of byParent.get(parentId) ?? []) {
      const level = Math.min(depth + 2, 6);
      out.push(`${"#".repeat(level)} ${d.title || "Untitled"}`);
      if (d.content?.trim()) out.push(d.content.trim());
      walk(d.id, depth + 1);
    }
  };
  walk(null, 0);
  return out.join("\n\n") + "\n";
}

function htmlDocument(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title.replace(/</g, "&lt;")}</title>
<style>
  body { font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    max-width: 820px; margin: 48px auto; padding: 0 24px; color: #1f2937; line-height: 1.65; }
  h1 { font-size: 1.9rem; margin: 1.6rem 0 .6rem; }
  h2 { font-size: 1.45rem; margin: 1.6rem 0 .5rem; border-bottom: 1px solid #e5e7eb; padding-bottom: .2rem; }
  h3 { font-size: 1.2rem; margin: 1.2rem 0 .4rem; }
  h4, h5, h6 { margin: 1rem 0 .3rem; }
  p { margin: .6rem 0; }
  ul, ol { margin: .6rem 0 .6rem 1.4rem; }
  a { color: #0d3a69; }
  code { background: #f3f4f6; border-radius: 4px; padding: .1rem .3rem; font-size: .85em; }
  pre { background: #f3f4f6; border-radius: 6px; padding: .8rem; overflow-x: auto; }
  pre code { background: none; padding: 0; }
  blockquote { border-left: 3px solid #e5e7eb; margin: .6rem 0; padding: .2rem .9rem; color: #6b7280; font-style: italic; }
  table { border-collapse: collapse; width: 100%; margin: .8rem 0; }
  th, td { border: 1px solid #d1d5db; padding: .35rem .6rem; text-align: left; }
  th { background: #f9fafb; }
  hr { border: none; border-top: 1px solid #e5e7eb; margin: 1.6rem 0; }
  @media print { body { margin: 0; max-width: none; } }
</style></head>
<body>${bodyHtml}</body></html>`;
}

export function ProjectDocs({
  projectId,
  projectName = "Project",
  meta = {},
}: {
  projectId: string;
  projectName?: string;
  meta?: ProjectDocxMeta;
}) {
  const qc = useQueryClient();
  const docsQuery = useQuery({
    queryKey: ["project-docs", projectId],
    queryFn: () =>
      listRecords<Doc>("project-documents", {
        projectId,
        sort: "position",
        order: "ASC",
        take: 1000,
      }),
  });
  const docs = useMemo(() => docsQuery.data?.data ?? [], [docsQuery.data]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [generating, setGenerating] = useState(false);
  const [draft, setDraft] = useState<{ id: string; title: string; content: string } | null>(null);
  const [genOpen, setGenOpen] = useState(false);
  const [genInstructions, setGenInstructions] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Doc | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["project-docs", projectId] });

  const byParent = useMemo(() => {
    const m: ByParent = new Map();
    for (const d of docs) {
      const k = d.parentId ?? null;
      const list = m.get(k) ?? [];
      list.push(d);
      m.set(k, list);
    }
    for (const list of m.values())
      list.sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));
    return m;
  }, [docs]);

  const roots = byParent.get(null) ?? [];
  const activeId = selectedId ?? roots[0]?.id ?? null;
  const active = docs.find((d) => d.id === activeId) ?? null;

  if (active && draft?.id !== active.id) {
    setDraft({ id: active.id, title: active.title, content: active.content ?? "" });
  }
  if (!active && draft) setDraft(null);

  const createPage = async (parentId: string | null) => {
    try {
      const siblings = (byParent.get(parentId) ?? []).length;
      const doc = await createRecord<Doc>("project-documents", {
        projectId,
        parentId,
        title: "Untitled",
        content: "",
        position: siblings,
      });
      await invalidate();
      setSelectedId(doc.id);
      setMode("write");
      setRenamingId(doc.id);
      if (parentId) setExpanded((s) => new Set(s).add(parentId));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not create page");
    }
  };

  const removePage = (doc: Doc) => setPendingDelete(doc);

  const confirmDelete = async () => {
    const doc = pendingDelete;
    if (!doc) return;
    setPendingDelete(null);
    try {
      await deleteRecord("project-documents", doc.id);
      await invalidate();
      if (activeId === doc.id) setSelectedId(null);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not delete page");
    }
  };

  const renamePage = async (docId: string, nextTitle: string) => {
    setRenamingId(null);
    const doc = docs.find((d) => d.id === docId);
    const t = nextTitle.trim() || "Untitled";
    if (!doc || t === doc.title) return;
    try {
      await updateRecord("project-documents", docId, { title: t });
      await invalidate();
      setDraft((d) => (d && d.id === docId ? { ...d, title: t } : d));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not rename page");
    }
  };

  const saveField = async (patch: Partial<Doc>, refreshTree = false) => {
    if (!active) return;
    try {
      await updateRecord("project-documents", active.id, patch as Record<string, unknown>);
      if (refreshTree) await invalidate();
      toast.success("Saved", { duration: 1200 });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not save");
    }
  };

  const generateWithAi = () => setGenOpen(true);

  const runGenerate = async () => {
    setGenOpen(false);
    setGenerating(true);
    try {
      const res = await apiClient.post<{
        technical: { title: string; content: string }[];
        user: { title: string; content: string }[];
        repo: string | null;
      }>(`/projects/${projectId}/doc-set/generate`, {
        instructions: genInstructions.trim() || null,
      });

      let rootPos = (byParent.get(null) ?? []).length;
      let firstId: string | null = null;
      const createSection = async (
        sectionTitle: string,
        pages: { title: string; content: string }[],
      ) => {
        if (!pages.length) return;
        const root = await createRecord<Doc>("project-documents", {
          projectId,
          parentId: null,
          title: sectionTitle,
          content: "",
          position: rootPos++,
        });
        firstId = firstId ?? root.id;
        for (let i = 0; i < pages.length; i++) {
          await createRecord<Doc>("project-documents", {
            projectId,
            parentId: root.id,
            title: pages[i].title,
            content: pages[i].content,
            position: i,
          });
        }
        setExpanded((s) => new Set(s).add(root.id));
      };

      await createSection("Technical Documentation", res.technical);
      await createSection("User Manual", res.user);
      await invalidate();
      if (firstId) setSelectedId(firstId);
      toast.success(
        res.repo ? `Documentation generated from ${res.repo}` : "Documentation generated",
      );
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not generate documentation");
    } finally {
      setGenerating(false);
      setGenInstructions("");
    }
  };

  const exportDocs = async (format: "md" | "html" | "pdf" | "docx") => {
    if (docs.length === 0) {
      toast.error("There are no pages to export yet.");
      return;
    }
    const base = `${slugify(projectName)}-documentation`;
    if (format === "docx") {
      try {
        const blob = await buildProjectDocx({
          projectName,
          meta,
          markdown: buildMarkdown(byParent, projectName, false),
        });
        saveBlob(`${base}.docx`, blob);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not build the Word document");
      }
      return;
    }
    const markdown = buildMarkdown(byParent, projectName);
    if (format === "md") {
      downloadBlob(`${base}.md`, markdown, "text/markdown");
      return;
    }
    const bodyHtml = marked.parse(markdown, { async: false }) as string;
    const full = htmlDocument(`${projectName} — Documentation`, bodyHtml);
    if (format === "html") {
      downloadBlob(`${base}.html`, full, "text/html");
      return;
    }
    // pdf: open a print window; the user saves as PDF.
    const w = window.open("", "_blank");
    if (!w) {
      toast.error("Allow pop-ups to export a PDF.");
      return;
    }
    w.document.write(full);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Documentation
        </span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={generateWithAi} disabled={generating}>
            {generating ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-1 h-4 w-4" />
            )}
            Generate with AI
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="mr-1 h-4 w-4" />
                Download all
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportDocs("docx")}>
                <FileTextIcon className="mr-2 h-4 w-4" />
                Word (.docx)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportDocs("md")}>
                <FileCode2 className="mr-2 h-4 w-4" />
                Markdown (.md)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportDocs("html")}>
                <FileType className="mr-2 h-4 w-4" />
                HTML (.html)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportDocs("pdf")}>
                <FileDown className="mr-2 h-4 w-4" />
                PDF (print)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[15rem_1fr]">
        {/* Tree sidebar */}
        <aside className="space-y-1 md:border-r md:pr-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Pages
            </span>
            <button
              type="button"
              onClick={() => createPage(null)}
              className="grid h-6 w-6 place-items-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label="New page"
              title="New page"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {docs.length === 0 && (
            <p className="px-1 py-2 text-xs text-muted-foreground">No pages yet.</p>
          )}

          <Tree
            parentId={null}
            depth={0}
            byParent={byParent}
            activeId={activeId}
            expanded={expanded}
            renamingId={renamingId}
            onToggle={(docId) =>
              setExpanded((s) => {
                const n = new Set(s);
                if (n.has(docId)) n.delete(docId);
                else n.add(docId);
                return n;
              })
            }
            onSelect={(docId) => {
              setSelectedId(docId);
              setMode("write");
            }}
            onStartRename={(docId) => setRenamingId(docId)}
            onRename={renamePage}
            onAddChild={(docId) => createPage(docId)}
            onDelete={removePage}
          />
        </aside>

        {/* Editor */}
        {!active ? (
          <div className="grid min-h-64 place-items-center rounded-lg border border-dashed border-border p-10 text-center">
            <div className="space-y-3">
              <BookText className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Document this project — architecture notes, runbooks, onboarding.
              </p>
              <Button size="sm" onClick={() => createPage(null)}>
                <Plus className="mr-1 h-4 w-4" />
                Create your first page
              </Button>
            </div>
          </div>
        ) : (
          <div className="min-w-0 space-y-3">
            <div className="flex items-center gap-2">
              <Input
                value={draft?.title ?? ""}
                onChange={(e) => setDraft((d) => (d ? { ...d, title: e.target.value } : d))}
                onBlur={() => {
                  const t = (draft?.title ?? "").trim() || "Untitled";
                  if (t !== active.title) saveField({ title: t }, true);
                }}
                placeholder="Page title"
                className="h-auto border-0 bg-transparent px-0 py-0 text-xl font-semibold shadow-none focus-visible:ring-0"
              />
              <div className="ml-auto flex items-center gap-0.5 rounded-md border border-border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setMode("write")}
                  aria-pressed={mode === "write"}
                  title="Write"
                  className={`grid h-7 w-7 place-items-center rounded transition ${mode === "write" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMode("preview")}
                  aria-pressed={mode === "preview"}
                  title="Preview"
                  className={`grid h-7 w-7 place-items-center rounded transition ${mode === "preview" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <Eye className="h-4 w-4" />
                </button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => removePage(active)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            {mode === "write" ? (
              <div className="grid gap-3 lg:grid-cols-2">
                <Textarea
                  value={draft?.content ?? ""}
                  onChange={(e) => setDraft((d) => (d ? { ...d, content: e.target.value } : d))}
                  onBlur={() => {
                    const c = draft?.content ?? "";
                    if (c !== (active.content ?? "")) saveField({ content: c || null });
                  }}
                  placeholder="Write in Markdown — # headings, **bold**, - lists, `code`, tables, - [ ] tasks…"
                  className="min-h-[60vh] resize-y font-mono text-sm leading-relaxed"
                />
                <div className="min-h-[60vh] overflow-y-auto rounded-md border border-border bg-card p-4 text-sm">
                  {draft?.content?.trim() ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                      {draft.content}
                    </ReactMarkdown>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Preview appears here as you type.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="min-h-[50vh] rounded-md border border-border bg-card p-6 text-sm">
                {draft?.content?.trim() ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                    {draft.content}
                  </ReactMarkdown>
                ) : (
                  <p className="text-sm text-muted-foreground">This page is empty.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate documentation with AI</DialogTitle>
            <DialogDescription>
              We'll draft a technical doc set and a user manual for this project. Add anything it
              should focus on (optional).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="gen-instructions">Focus / instructions</Label>
            <Textarea
              id="gen-instructions"
              rows={4}
              value={genInstructions}
              onChange={(e) => setGenInstructions(e.target.value)}
              placeholder="e.g. emphasise the payments flow and the admin setup steps"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenOpen(false)}>
              Cancel
            </Button>
            <Button onClick={runGenerate} disabled={generating}>
              {generating ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-1 h-4 w-4" />
              )}
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete && (byParent.get(pendingDelete.id)?.length ?? 0) > 0
                ? `Delete "${pendingDelete.title}" and its sub-pages?`
                : `Delete "${pendingDelete?.title ?? ""}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function downloadBlob(filename: string, content: string, type: string) {
  saveBlob(filename, new Blob([content], { type: `${type};charset=utf-8` }));
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function Tree({
  parentId,
  depth,
  byParent,
  activeId,
  expanded,
  renamingId,
  onToggle,
  onSelect,
  onStartRename,
  onRename,
  onAddChild,
  onDelete,
}: {
  parentId: string | null;
  depth: number;
  byParent: ByParent;
  activeId: string | null;
  expanded: Set<string>;
  renamingId: string | null;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  onStartRename: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onAddChild: (id: string) => void;
  onDelete: (doc: Doc) => void;
}) {
  const nodes = byParent.get(parentId) ?? [];
  if (nodes.length === 0) return null;
  return (
    <div className={depth > 0 ? "ml-3 border-l border-border/60 pl-1" : ""}>
      {nodes.map((doc) => {
        const children = byParent.get(doc.id) ?? [];
        const hasChildren = children.length > 0;
        const isOpen = expanded.has(doc.id);
        const isActive = activeId === doc.id;
        const isRenaming = renamingId === doc.id;
        return (
          <div key={doc.id}>
            <div
              className={`group flex items-center gap-1 rounded-md px-1 py-1 transition hover:bg-muted/60 ${
                isActive ? "bg-muted font-medium" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => hasChildren && onToggle(doc.id)}
                className={`grid h-4 w-4 shrink-0 place-items-center text-muted-foreground ${hasChildren ? "" : "invisible"}`}
                aria-label={isOpen ? "Collapse" : "Expand"}
              >
                <ChevronRight className={`h-3.5 w-3.5 transition ${isOpen ? "rotate-90" : ""}`} />
              </button>
              {isRenaming ? (
                <input
                  autoFocus
                  defaultValue={doc.title}
                  onFocus={(e) => e.currentTarget.select()}
                  onBlur={(e) => onRename(doc.id, e.currentTarget.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                    else if (e.key === "Escape") onRename(doc.id, doc.title);
                  }}
                  className="min-w-0 flex-1 rounded border border-primary/40 bg-background px-1 py-0.5 text-sm focus:outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onSelect(doc.id)}
                  onDoubleClick={() => onStartRename(doc.id)}
                  title="Double-click to rename"
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-sm"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{doc.title || "Untitled"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartRename(doc.id)}
                className="grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 transition hover:bg-background hover:text-foreground group-hover:opacity-100"
                aria-label="Rename page"
                title="Rename"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onAddChild(doc.id)}
                className="grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 transition hover:bg-background hover:text-foreground group-hover:opacity-100"
                aria-label="Add sub-page"
                title="Add sub-page"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(doc)}
                className="grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 transition hover:bg-background hover:text-destructive group-hover:opacity-100"
                aria-label="Delete page"
                title="Delete page"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            {hasChildren && isOpen && (
              <Tree
                parentId={doc.id}
                depth={depth + 1}
                byParent={byParent}
                activeId={activeId}
                expanded={expanded}
                renamingId={renamingId}
                onToggle={onToggle}
                onSelect={onSelect}
                onStartRename={onStartRename}
                onRename={onRename}
                onAddChild={onAddChild}
                onDelete={onDelete}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
