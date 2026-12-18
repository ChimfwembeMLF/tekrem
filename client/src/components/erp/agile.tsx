import { useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bug,
  BookOpen,
  CheckSquare,
  FlaskConical,
  Wrench,
  Plus,
  Trash2,
  Play,
  CheckCheck,
  Rocket,
  MessageSquare,
  LayoutGrid,
  Table2,
  List,
  User,
  Calendar,
  Hash,
  Tag,
  Flag,
  Layers,
  Milestone,
  CircleDashed,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Sheet as Dialog,
  SheetContent as DialogContent,
  SheetHeader as DialogHeader,
  SheetTitle as DialogTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StatusBadge } from "@/components/erp/data-page";
import { createRecord, deleteRecord, updateRecord, useLookup } from "@/features/records";
import { useAgile, useTaskComments, type Board, type BoardColumn } from "@/features/projects";
import { humanize, shortDate, PRIORITIES } from "@/lib/erp";
import { useServerFn } from "@tanstack/react-start";
import { Wand2, Loader2 } from "lucide-react";
import { draftStoryFn } from "@/lib/ai/story-assist.functions";

type R = Record<string, any>;

export const ISSUE_TYPES = ["story", "task", "bug", "spike", "chore"];

// Shown only when a project's columns haven't loaded/seeded yet, so the board is never blank.
const DEFAULT_COLUMNS: BoardColumn[] = [
  {
    id: "todo",
    projectId: "",
    name: "Todo",
    colKey: "todo",
    position: 0,
    category: "todo",
    color: "#a1a1aa",
  },
  {
    id: "in_progress",
    projectId: "",
    name: "In progress",
    colKey: "in_progress",
    position: 1,
    category: "active",
    color: "#f59e0b",
  },
  {
    id: "review",
    projectId: "",
    name: "Review",
    colKey: "review",
    position: 2,
    category: "active",
    color: "#8b5cf6",
  },
  {
    id: "blocked",
    projectId: "",
    name: "Blocked",
    colKey: "blocked",
    position: 3,
    category: "active",
    color: "#ef4444",
  },
  {
    id: "done",
    projectId: "",
    name: "Done",
    colKey: "done",
    position: 4,
    category: "done",
    color: "#10b981",
  },
];

const COLUMN_CATEGORIES: { value: string; label: string }[] = [
  { value: "todo", label: "To-do (start)" },
  { value: "active", label: "In progress" },
  { value: "done", label: "Done (counts complete)" },
];

const COLUMN_COLORS = [
  "#a1a1aa",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#10b981",
  "#3b82f6",
  "#ec4899",
  "#14b8a6",
];

/** A small colored status dot. */
function Dot({ color, className = "h-2 w-2" }: { color?: string; className?: string }) {
  return (
    <span
      className={`${className} shrink-0 rounded-full`}
      style={{ background: color || "#a1a1aa" }}
    />
  );
}

/** Derives the ordered columns and lookups for a board, falling back to defaults. */
function useColumns(data: Board | undefined) {
  return useMemo(() => {
    const seeded = (data?.columns?.length ?? 0) > 0;
    const columns = seeded
      ? [...(data as Board).columns].sort((a, b) => a.position - b.position)
      : DEFAULT_COLUMNS;
    const colorByKey: Record<string, string> = { backlog: "#a1a1aa" };
    const labelByKey: Record<string, string> = { backlog: "Backlog" };
    for (const c of columns) {
      colorByKey[c.colKey] = c.color;
      labelByKey[c.colKey] = c.name;
    }
    const doneSet = new Set(columns.filter((c) => c.category === "done").map((c) => c.colKey));
    const states = ["backlog", ...columns.map((c) => c.colKey)];
    const firstKey = columns[0]?.colKey ?? "todo";
    return { columns, seeded, colorByKey, labelByKey, doneSet, states, firstKey };
  }, [data]);
}

/** Per-column popover menu: rename, reorder, recolor, set category, delete. */
function ColumnMenu({
  column,
  index,
  total,
  cardCount,
  onRename,
  onMove,
  onCategory,
  onColor,
  onDelete,
}: {
  column: BoardColumn;
  index: number;
  total: number;
  cardCount: number;
  onRename: (name: string) => void;
  onMove: (dir: -1 | 1) => void;
  onCategory: (category: string) => void;
  onColor: (color: string) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(column.name);
  const [confirming, setConfirming] = useState(false);

  const saveName = () => {
    const next = name.trim();
    if (next && next !== column.name) onRename(next);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setConfirming(false);
          setName(column.name);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="grid h-6 w-6 place-items-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label={`Edit ${column.name}`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60 space-y-3 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveName();
            setOpen(false);
          }}
          className="space-y-1.5"
        >
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Name</Label>
          <div className="flex items-center gap-1.5">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              className="h-8 text-sm"
            />
            <Button type="submit" size="sm" variant="secondary" className="h-8 px-2">
              <Check className="h-4 w-4" />
            </Button>
          </div>
        </form>

        <div className="space-y-1.5">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Color</Label>
          <div className="flex flex-wrap gap-1.5">
            {COLUMN_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onColor(c)}
                aria-label={`Set color ${c}`}
                className={`h-5 w-5 rounded-full ring-offset-1 transition ${
                  column.color.toLowerCase() === c ? "ring-2 ring-foreground" : ""
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Category
          </Label>
          <Select value={column.category} onValueChange={onCategory}>
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COLUMN_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-2 border-t pt-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              disabled={index === 0}
              onClick={() => onMove(-1)}
              aria-label="Move left"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              disabled={index === total - 1}
              onClick={() => onMove(1)}
              aria-label="Move right"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          {confirming ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="h-7"
              onClick={() => {
                onDelete();
                setOpen(false);
              }}
            >
              {cardCount > 0 ? `Delete · ${cardCount} → Backlog` : "Confirm delete"}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-destructive hover:text-destructive"
              onClick={() => setConfirming(true)}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Delete
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

const typeIcon: Record<string, ReactNode> = {
  story: <BookOpen className="h-3.5 w-3.5 text-emerald-600" />,
  task: <CheckSquare className="h-3.5 w-3.5 text-primary" />,
  bug: <Bug className="h-3.5 w-3.5 text-destructive" />,
  spike: <FlaskConical className="h-3.5 w-3.5 text-amber-600" />,
  chore: <Wrench className="h-3.5 w-3.5 text-muted-foreground" />,
};

// Plane-style priority signal-bars icon.
const PRIORITY_META: Record<
  string,
  { label: string; bars: number; cls: string; filled?: boolean }
> = {
  urgent: { label: "Urgent", bars: 3, cls: "border-red-500 bg-red-500 text-white", filled: true },
  high: { label: "High", bars: 3, cls: "border-orange-300 text-orange-500" },
  medium: { label: "Medium", bars: 2, cls: "border-amber-300 text-amber-500" },
  low: { label: "Low", bars: 1, cls: "border-zinc-300 text-zinc-400" },
};

function PriorityIcon({ value }: { value?: string }) {
  const m = value ? PRIORITY_META[value] : undefined;
  if (!m)
    return (
      <span
        title="No priority"
        className="grid h-4 w-4 place-items-center rounded-[3px] border border-dashed border-border text-[9px] leading-none text-muted-foreground"
      >
        —
      </span>
    );
  return (
    <span
      title={m.label}
      className={`inline-flex h-4 w-4 items-end justify-center gap-px rounded-[3px] border px-[2.5px] pb-[2.5px] ${m.cls}`}
    >
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className="w-[2px] rounded-[1px]"
          style={{
            height: `${i * 2 + 1}px`,
            background: i <= m.bars ? "currentColor" : "transparent",
            opacity: i <= m.bars ? 1 : 0.3,
            boxShadow: i > m.bars ? "inset 0 0 0 0.5px currentColor" : "none",
          }}
        />
      ))}
    </span>
  );
}

type Agile = ReturnType<typeof useAgile>;

export { useAgile };

function CardTile({
  t,
  epics,
  people,
  onOpen,
  draggable = true,
}: {
  t: R;
  epics: R[];
  people: R[];
  onOpen: () => void;
  draggable?: boolean;
}) {
  const epic = epics.find((e) => e.id === t.epicId);
  const who = people.find((p) => p.id === t.assigneeId)?.fullName as string | undefined;
  const initials = who
    ?.split(" ")
    .map((s: string) => s[0])
    .slice(0, 2)
    .join("");
  const labels: string[] = Array.isArray(t.labels) ? t.labels : [];
  return (
    <div
      role="button"
      tabIndex={0}
      draggable={draggable}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="group cursor-pointer rounded-md border border-border bg-card px-3 py-2.5 text-left shadow-xs transition hover:border-foreground/20 hover:shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium tracking-tight text-muted-foreground">
          #{String(t.id).slice(-4).toUpperCase()}
        </span>
        <PriorityIcon value={t.priority} />
      </div>
      <p className="mt-1 line-clamp-2 text-[13px] font-medium leading-snug text-foreground">
        {t.title}
      </p>
      {(epic || labels.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {epic && (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium"
              style={{ borderColor: epic.color, color: epic.color }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: epic.color }} />
              {epic.title}
            </span>
          )}
          {labels.slice(0, 3).map((l) => (
            <span
              key={l}
              className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
            >
              {l}
            </span>
          ))}
        </div>
      )}
      <div className="mt-2 flex items-center gap-2 text-muted-foreground">
        <span title={humanize(t.issueType)}>{typeIcon[t.issueType]}</span>
        <span className="ml-auto flex items-center gap-2">
          {t.storyPoints != null && (
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground/70">
              {t.storyPoints}
            </span>
          )}
          {who && (
            <span
              title={who}
              className="grid h-5 w-5 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary ring-1 ring-background"
            >
              {initials}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

export function AgileBoard({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const people = useLookup("users", "fullName").data ?? [];
  const active = data?.sprints.find((s) => s.status === "active");
  const [sprintFilter, setSprintFilter] = useState<string>("auto");
  const [epicFilter, setEpicFilter] = useState("all");
  const [open, setOpen] = useState<R | null>(null);
  const [addCol, setAddCol] = useState<string | null>(null);
  const [addText, setAddText] = useState("");
  const [layout, setLayout] = useState<"board" | "list" | "spreadsheet">("board");
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColName, setNewColName] = useState("");
  const { columns, seeded, colorByKey, labelByKey, doneSet, states, firstKey } = useColumns(data);
  if (!data) return null;

  // --- column management ---------------------------------------------------
  const addColumn = () => {
    const name = newColName.trim();
    if (!name) {
      setAddingColumn(false);
      return;
    }
    run(() => createRecord("board-columns", { projectId, name }));
    setNewColName("");
    setAddingColumn(false);
  };
  const renameColumn = (id: string, name: string) =>
    run(() => updateRecord("board-columns", id, { name }));
  const recolorColumn = (id: string, color: string) =>
    run(() => updateRecord("board-columns", id, { color }));
  const recategorizeColumn = (id: string, category: string) =>
    run(() => updateRecord("board-columns", id, { category }));
  const moveColumn = (index: number, dir: -1 | 1) => {
    const a = columns[index];
    const b = columns[index + dir];
    if (!a || !b) return;
    run(() =>
      Promise.all([
        updateRecord("board-columns", a.id, { position: b.position }),
        updateRecord("board-columns", b.id, { position: a.position }),
      ]),
    );
  };
  const deleteColumn = (id: string) => run(() => deleteRecord("board-columns", id));

  const createInColumn = (col: string, title: string) => {
    run(() =>
      createRecord("tasks", {
        projectId,
        title,
        status: col,
        priority: "medium",
        issueType: "task",
        sprintId: sprintId !== "all" ? sprintId : null,
        epicId: epicFilter !== "all" ? epicFilter : null,
        position: data.tasks.length,
      }),
    );
  };

  const addCard = (col: string) => {
    const title = addText.trim();
    if (!title) {
      setAddCol(null);
      return;
    }
    createInColumn(col, title);
    setAddText("");
  };

  const sprintId = sprintFilter === "auto" ? (active?.id ?? "all") : sprintFilter;
  const cards = data.tasks.filter(
    (t) =>
      t.status !== "backlog" &&
      (sprintId === "all" || t.sprintId === sprintId) &&
      (epicFilter === "all" || t.epicId === epicFilter),
  );
  const done = cards.filter((c) => doneSet.has(c.status));
  const pts = (l: R[]) => l.reduce((s, c) => s + (c.storyPoints ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={sprintFilter} onValueChange={setSprintFilter}>
          <SelectTrigger className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">
              {active ? `Active: ${active.name}` : "Active sprint (none)"}
            </SelectItem>
            <SelectItem value="all">All cards</SelectItem>
            {data.sprints.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name} · {humanize(s.status)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={epicFilter} onValueChange={setEpicFilter}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All epics</SelectItem>
            {data.epics.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {done.length}/{cards.length} cards · {pts(done)}/{pts(cards)} points
          </span>
          <div className="inline-flex items-center gap-0.5 rounded-md border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setLayout("board")}
              aria-pressed={layout === "board"}
              title="Board"
              className={`grid h-7 w-7 place-items-center rounded transition ${layout === "board" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout("list")}
              aria-pressed={layout === "list"}
              title="List"
              className={`grid h-7 w-7 place-items-center rounded transition ${layout === "list" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout("spreadsheet")}
              aria-pressed={layout === "spreadsheet"}
              title="Spreadsheet"
              className={`grid h-7 w-7 place-items-center rounded transition ${layout === "spreadsheet" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Table2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      {active && sprintId === active.id && (
        <div className="rounded-md border bg-muted/30 p-3 text-sm">
          <span className="font-semibold">{active.name}</span>
          {active.goal && <span className="text-muted-foreground"> — {active.goal}</span>}
          <span className="ml-2 text-xs text-muted-foreground">
            {shortDate(active.startDate)} → {shortDate(active.endDate)}
          </span>
          <Progress
            className="mt-2 h-1.5"
            value={pts(cards) ? (pts(done) / pts(cards)) * 100 : 0}
          />
        </div>
      )}
      {layout === "spreadsheet" ? (
        <SpreadsheetView
          rows={cards}
          epics={data.epics}
          people={people}
          run={run}
          onOpen={(t) => setOpen(t)}
          states={states}
          colorByKey={colorByKey}
          labelByKey={labelByKey}
        />
      ) : layout === "list" ? (
        <ListView
          rows={cards}
          epics={data.epics}
          people={people}
          run={run}
          onOpen={(t) => setOpen(t)}
          onCreate={createInColumn}
          columns={columns}
          colorByKey={colorByKey}
        />
      ) : (
        <>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {columns.map((column, index) => {
              const col = column.colKey;
              const list = cards.filter((c) => c.status === col);
              const adding = addCol === col;
              return (
                <div
                  key={column.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) run(() => updateRecord("tasks", id, { status: col }));
                  }}
                  className="flex w-72 shrink-0 flex-col gap-2"
                >
                  <div className="flex items-center gap-2 px-1">
                    <Dot color={column.color} className="h-2.5 w-2.5" />
                    <span className="text-sm font-semibold">{column.name}</span>
                    <span className="rounded-full bg-muted px-1.5 text-[11px] font-medium text-muted-foreground">
                      {list.length}
                    </span>
                    <div className="ml-auto flex items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setAddCol(col);
                          setAddText("");
                        }}
                        className="grid h-6 w-6 place-items-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        aria-label={`Add issue to ${column.name}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      {seeded && (
                        <ColumnMenu
                          column={column}
                          index={index}
                          total={columns.length}
                          cardCount={data.tasks.filter((t) => t.status === col).length}
                          onRename={(name) => renameColumn(column.id, name)}
                          onMove={(dir) => moveColumn(index, dir)}
                          onCategory={(category) => recategorizeColumn(column.id, category)}
                          onColor={(color) => recolorColumn(column.id, color)}
                          onDelete={() => deleteColumn(column.id)}
                        />
                      )}
                    </div>
                  </div>
                  <div className="flex min-h-24 flex-col gap-2 rounded-lg bg-muted/40 p-1.5">
                    {list.map((t) => (
                      <CardTile
                        key={t.id}
                        t={t}
                        epics={data.epics}
                        people={people}
                        onOpen={() => setOpen(t)}
                      />
                    ))}
                    {adding && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          addCard(col);
                        }}
                      >
                        <Input
                          autoFocus
                          value={addText}
                          onChange={(e) => setAddText(e.target.value)}
                          onBlur={() => {
                            if (!addText.trim()) setAddCol(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") setAddCol(null);
                          }}
                          placeholder="Issue title…"
                          className="h-8 bg-card text-sm shadow-xs"
                        />
                      </form>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAddCol(col);
                        setAddText("");
                      }}
                      className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New issue
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Add-column control */}
            {seeded && (
              <div className="w-64 shrink-0">
                {addingColumn ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addColumn();
                    }}
                    className="px-1"
                  >
                    <Input
                      autoFocus
                      value={newColName}
                      onChange={(e) => setNewColName(e.target.value)}
                      onBlur={addColumn}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setNewColName("");
                          setAddingColumn(false);
                        }
                      }}
                      placeholder="Column name — e.g. UAT"
                      className="h-8 text-sm"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingColumn(true);
                      setNewColName("");
                    }}
                    className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground transition hover:border-foreground/30 hover:text-foreground"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add column
                  </button>
                )}
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Drag cards between columns. Click a card for details and comments.
          </p>
        </>
      )}
      <CardDialog card={open} onClose={() => setOpen(null)} agile={agile} />
    </div>
  );
}

const inlineTrigger =
  "h-8 w-full border-0 bg-transparent px-2 text-[13px] shadow-none focus:ring-0 focus:ring-offset-0 hover:bg-muted/60 data-[placeholder]:text-muted-foreground";

function SpreadsheetView({
  rows,
  epics,
  people,
  run,
  onOpen,
  states,
  colorByKey,
  labelByKey,
}: {
  rows: R[];
  epics: R[];
  people: R[];
  run: Agile["run"];
  onOpen: (t: R) => void;
  states: string[];
  colorByKey: Record<string, string>;
  labelByKey: Record<string, string>;
}) {
  const set = (id: string, patch: R) => run(() => updateRecord("tasks", id, patch));
  if (rows.length === 0)
    return (
      <p className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        No issues match these filters.
      </p>
    );
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[56rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40 text-left text-xs font-medium text-muted-foreground">
            <th className="px-3 py-2 font-medium">Issue</th>
            <th className="w-36 px-3 py-2 font-medium">State</th>
            <th className="w-32 px-3 py-2 font-medium">Priority</th>
            <th className="w-40 px-3 py-2 font-medium">Assignee</th>
            <th className="w-40 px-3 py-2 font-medium">Epic</th>
            <th className="px-3 py-2 font-medium">Labels</th>
            <th className="w-20 px-3 py-2 text-right font-medium">Points</th>
            <th className="w-28 px-3 py-2 font-medium">Due</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const epic = epics.find((e) => e.id === t.epicId);
            const labels: string[] = Array.isArray(t.labels) ? t.labels : [];
            return (
              <tr key={t.id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                <td className="px-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => onOpen(t)}
                    className="flex items-center gap-2 text-left"
                  >
                    <span className="shrink-0" title={humanize(t.issueType)}>
                      {typeIcon[t.issueType]}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      #{String(t.id).slice(-4).toUpperCase()}
                    </span>
                    <span className="max-w-[24rem] truncate font-medium hover:text-primary hover:underline">
                      {t.title}
                    </span>
                  </button>
                </td>
                <td className="px-1">
                  <Select value={t.status} onValueChange={(v) => set(t.id, { status: v })}>
                    <SelectTrigger className={inlineTrigger}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {states.map((v) => (
                        <SelectItem key={v} value={v}>
                          <span className="flex items-center gap-2">
                            <Dot color={colorByKey[v]} />
                            {labelByKey[v] ?? humanize(v)}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-1">
                  <Select value={t.priority} onValueChange={(v) => set(t.id, { priority: v })}>
                    <SelectTrigger className={inlineTrigger}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          <span className="flex items-center gap-2">
                            <PriorityIcon value={p} />
                            {humanize(p)}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-1">
                  <Select
                    value={t.assigneeId ?? "__none__"}
                    onValueChange={(v) => set(t.id, { assigneeId: v === "__none__" ? null : v })}
                  >
                    <SelectTrigger className={inlineTrigger}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">
                        <span className="text-muted-foreground">Unassigned</span>
                      </SelectItem>
                      {people.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-3 py-1.5">
                  {epic ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium"
                      style={{ borderColor: epic.color, color: epic.color }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: epic.color }}
                      />
                      {epic.title}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-3 py-1.5">
                  <div className="flex flex-wrap gap-1">
                    {labels.length === 0 && (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                    {labels.slice(0, 4).map((l) => (
                      <span
                        key={l}
                        className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-1.5 text-right">
                  <input
                    type="number"
                    defaultValue={t.storyPoints ?? ""}
                    onBlur={(e) => {
                      const raw = e.target.value.trim();
                      const n = raw === "" ? null : Number(raw);
                      if (n !== (t.storyPoints ?? null)) set(t.id, { storyPoints: n });
                    }}
                    className="w-12 rounded bg-transparent px-1 py-0.5 text-right font-mono text-xs hover:bg-muted/60 focus:bg-muted/60 focus:outline-none"
                  />
                </td>
                <td className="px-3 py-1.5 text-xs text-muted-foreground">
                  {t.dueDate ? shortDate(t.dueDate) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ListView({
  rows,
  epics,
  people,
  run,
  onOpen,
  onCreate,
  columns,
}: {
  rows: R[];
  epics: R[];
  people: R[];
  run: Agile["run"];
  onOpen: (t: R) => void;
  onCreate: (col: string, title: string) => void;
  columns: BoardColumn[];
  colorByKey: Record<string, string>;
}) {
  const [addCol, setAddCol] = useState<string | null>(null);
  const [text, setText] = useState("");
  return (
    <div className="divide-y divide-border rounded-lg border border-border">
      {columns.map((column) => {
        const col = column.colKey;
        const list = rows.filter((c) => c.status === col);
        const adding = addCol === col;
        return (
          <div
            key={column.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const id = e.dataTransfer.getData("text/plain");
              if (id) run(() => updateRecord("tasks", id, { status: col }));
            }}
          >
            <div className="flex items-center gap-2 bg-muted/40 px-3 py-1.5">
              <Dot color={column.color} className="h-2.5 w-2.5" />
              <span className="text-sm font-semibold">{column.name}</span>
              <span className="rounded-full bg-muted px-1.5 text-[11px] font-medium text-muted-foreground">
                {list.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setAddCol(col);
                  setText("");
                }}
                className="ml-auto grid h-6 w-6 place-items-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label={`Add issue to ${column.name}`}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {list.map((t) => {
              const epic = epics.find((e) => e.id === t.epicId);
              const who = people.find((p) => p.id === t.assigneeId)?.fullName as string | undefined;
              const labels: string[] = Array.isArray(t.labels) ? t.labels : [];
              return (
                <div
                  key={t.id}
                  role="button"
                  tabIndex={0}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                  onClick={() => onOpen(t)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpen(t);
                    }
                  }}
                  className="flex cursor-pointer items-center gap-3 px-3 py-2 transition hover:bg-muted/40"
                >
                  <PriorityIcon value={t.priority} />
                  <span className="shrink-0" title={humanize(t.issueType)}>
                    {typeIcon[t.issueType]}
                  </span>
                  <span className="w-12 shrink-0 font-mono text-[11px] text-muted-foreground">
                    #{String(t.id).slice(-4).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{t.title}</span>
                  {epic && (
                    <span
                      className="hidden items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium sm:inline-flex"
                      style={{ borderColor: epic.color, color: epic.color }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: epic.color }}
                      />
                      {epic.title}
                    </span>
                  )}
                  {labels.slice(0, 2).map((l) => (
                    <span
                      key={l}
                      className="hidden rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline"
                    >
                      {l}
                    </span>
                  ))}
                  {t.storyPoints != null && (
                    <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground/70">
                      {t.storyPoints}
                    </span>
                  )}
                  {who && (
                    <span
                      title={who}
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary"
                    >
                      {who
                        .split(" ")
                        .map((s: string) => s[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                  )}
                </div>
              );
            })}
            {adding ? (
              <form
                className="px-3 py-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const title = text.trim();
                  if (!title) {
                    setAddCol(null);
                    return;
                  }
                  onCreate(col, title);
                  setText("");
                }}
              >
                <Input
                  autoFocus
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onBlur={() => {
                    if (!text.trim()) setAddCol(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setAddCol(null);
                  }}
                  placeholder="Issue title…"
                  className="h-8 text-sm"
                />
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAddCol(col);
                  setText("");
                }}
                className="flex w-full items-center gap-1 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
                New issue
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Section header shared by the non-board tabs: title + description, with an optional action slot. */
function PanelIntro({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 className="font-display text-base font-semibold tracking-tight">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

/** Friendly empty state: tinted icon, headline and a hint. */
function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint: string }) {
  return (
    <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </span>
      <p className="text-sm font-medium">{title}</p>
      <p className="max-w-sm text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/** Compact circular progress indicator. */
function Ring({
  value,
  size = 44,
  color = "hsl(var(--primary))",
  label,
}: {
  value: number;
  size?: number;
  color?: string;
  label?: string;
}) {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={color}
          strokeDasharray={circ}
          strokeDashoffset={circ - (circ * pct) / 100}
        />
      </svg>
      <span className="absolute text-[10px] font-semibold tabular-nums">
        {label ?? `${Math.round(pct)}%`}
      </span>
    </div>
  );
}

/** Days between now and an ISO date; negative when past. */
function daysUntil(date?: string | null): number | null {
  if (!date) return null;
  const ms = new Date(date).getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

const SPRINT_STATUS: Record<string, { label: string; dot: string; cls: string }> = {
  planned: { label: "Planned", dot: "bg-zinc-400", cls: "text-muted-foreground" },
  active: { label: "Active", dot: "bg-emerald-500", cls: "text-emerald-600 dark:text-emerald-400" },
  completed: {
    label: "Completed",
    dot: "bg-violet-500",
    cls: "text-violet-600 dark:text-violet-400",
  },
};

export function Backlog({
  projectId,
  agile,
  projectType,
}: {
  projectId: string;
  agile: Agile;
  projectType?: string | null;
}) {
  const { data, run } = agile;
  const people = useLookup("users", "fullName").data ?? [];
  const [open, setOpen] = useState<R | null>(null);
  const [f, setF] = useState({ title: "", issueType: "story", storyPoints: "" });
  const { doneSet, firstKey } = useColumns(data);
  if (!data) return null;
  const openSprints = data.sprints.filter((s) => s.status !== "completed");
  const groups = [
    ...openSprints.map((s) => ({ id: s.id as string | null, name: s.name, status: s.status })),
    { id: null as string | null, name: "Backlog", status: null as string | null },
  ];
  const backlogCount = data.tasks.filter(
    (t) => (t.sprintId ?? null) === null && !doneSet.has(t.status),
  ).length;

  return (
    <div className="space-y-5">
      <PanelIntro
        title="Backlog"
        description="Everything not yet done, grouped by open cycle. Drag a card to plan it into a cycle."
      >
        <AiStoryDrafter projectId={projectId} projectType={projectType ?? null} agile={agile} />
      </PanelIntro>

      <form
        className="flex flex-wrap gap-2 rounded-xl border border-border bg-muted/30 p-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim()) return;
          run(() =>
            createRecord("tasks", {
              projectId,
              title: f.title,
              issueType: f.issueType,
              storyPoints: f.storyPoints ? Number(f.storyPoints) : null,
              status: "backlog",
              priority: "medium",
              position: data.tasks.length,
            }),
          );
          setF({ ...f, title: "", storyPoints: "" });
        }}
      >
        <Input
          className="min-w-48 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
          placeholder="New backlog item — e.g. As a client I can reset my password"
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
        />
        <Select value={f.issueType} onValueChange={(v) => setF({ ...f, issueType: v })}>
          <SelectTrigger className="w-32 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ISSUE_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                <span className="flex items-center gap-2">
                  {typeIcon[t]}
                  {humanize(t)}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="w-20 bg-card"
          type="number"
          placeholder="Pts"
          value={f.storyPoints}
          onChange={(e) => setF({ ...f, storyPoints: e.target.value })}
        />
        <Button type="submit">
          <Plus className="mr-1 h-4 w-4" />
          Add
        </Button>
      </form>

      {groups.map((g) => {
        const list = data.tasks.filter(
          (t) => (t.sprintId ?? null) === g.id && !doneSet.has(t.status),
        );
        const pts = list.reduce((s, c) => s + (c.storyPoints ?? 0), 0);
        const chip = g.status ? SPRINT_STATUS[g.status] : null;
        return (
          <div
            key={g.id ?? "backlog"}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const id = e.dataTransfer.getData("text/plain");
              if (!id) return;
              const t = data.tasks.find((x) => x.id === id);
              const status = g.id ? (t?.status === "backlog" ? firstKey : t?.status) : "backlog";
              run(() => updateRecord("tasks", id, { sprintId: g.id, status }));
            }}
            className="overflow-hidden rounded-xl border border-border"
          >
            <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-3 py-2">
              <span
                className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${chip ? chip.dot : "bg-zinc-400"}`}
              />
              <span className="text-sm font-semibold">{g.name}</span>
              {chip && <span className={`text-[11px] font-medium ${chip.cls}`}>{chip.label}</span>}
              <span className="ml-auto text-xs font-normal text-muted-foreground">
                {list.length} {list.length === 1 ? "item" : "items"} · {pts} pts
              </span>
            </div>
            <div className="grid gap-2 bg-muted/20 p-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((t) => (
                <CardTile
                  key={t.id}
                  t={t}
                  epics={data.epics}
                  people={people}
                  onOpen={() => setOpen(t)}
                />
              ))}
              {list.length === 0 && (
                <p className="col-span-full px-2 py-6 text-center text-xs text-muted-foreground">
                  {g.id ? "Drag cards here to add them to this cycle." : "Nothing in the backlog."}
                </p>
              )}
            </div>
          </div>
        );
      })}

      {data.tasks.length === 0 && backlogCount === 0 && (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Your backlog is empty"
          hint="Add items above or draft a user story with AI, then drag them into a cycle when you're ready to build."
        />
      )}
      <CardDialog card={open} onClose={() => setOpen(null)} agile={agile} />
    </div>
  );
}

export function SprintsPanel({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const [f, setF] = useState({ name: "", goal: "", startDate: "", endDate: "" });
  const { doneSet } = useColumns(data);
  if (!data) return null;
  return (
    <div className="space-y-5">
      <PanelIntro
        title="Cycles"
        description="Time-boxed sprints. Plan work from the backlog, start a cycle, and watch points burn down."
      />

      <form
        className="grid gap-2 rounded-xl border border-border bg-muted/30 p-2 sm:grid-cols-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.name.trim()) return;
          run(() =>
            createRecord("sprints", {
              projectId,
              name: f.name,
              goal: f.goal || null,
              startDate: f.startDate || null,
              endDate: f.endDate || null,
            }),
          );
          setF({ name: "", goal: "", startDate: "", endDate: "" });
        }}
      >
        <Input
          className="bg-card"
          placeholder={`Cycle ${data.sprints.length + 1}`}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
        <Input
          className="bg-card sm:col-span-2"
          placeholder="Goal (optional)"
          value={f.goal}
          onChange={(e) => setF({ ...f, goal: e.target.value })}
        />
        <div className="flex gap-2 sm:col-span-2">
          <Input
            type="date"
            className="bg-card"
            value={f.startDate}
            onChange={(e) => setF({ ...f, startDate: e.target.value })}
          />
          <Input
            type="date"
            className="bg-card"
            value={f.endDate}
            onChange={(e) => setF({ ...f, endDate: e.target.value })}
          />
          <Button type="submit">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </form>

      {data.sprints.map((s) => {
        const cards = data.tasks.filter((t) => t.sprintId === s.id);
        const total = cards.reduce((a, c) => a + (c.storyPoints ?? 0), 0);
        const done = cards
          .filter((c) => doneSet.has(c.status))
          .reduce((a, c) => a + (c.storyPoints ?? 0), 0);
        const pct = total ? (done / total) * 100 : 0;
        const chip = SPRINT_STATUS[s.status] ?? SPRINT_STATUS.planned;
        const left = daysUntil(s.endDate);
        const timing =
          s.status === "active" && left != null
            ? left >= 0
              ? `${left}d left`
              : `${-left}d overdue`
            : s.status === "planned" && s.startDate
              ? `Starts ${shortDate(s.startDate)}`
              : null;
        return (
          <Card
            key={s.id}
            className={s.status === "active" ? "border-emerald-500/30 shadow-sm" : ""}
          >
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <Ring value={pct} color={s.status === "active" ? "#10b981" : "#8b5cf6"} />
              <div className="min-w-48 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  <span className={`inline-block h-2 w-2 rounded-full ${chip.dot}`} />
                  {s.name}
                  <span className={`text-[11px] font-medium ${chip.cls}`}>{chip.label}</span>
                  {timing && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {timing}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {s.goal || "No goal set"}
                  {s.startDate || s.endDate
                    ? ` · ${shortDate(s.startDate)} → ${shortDate(s.endDate)}`
                    : ""}
                </p>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  {done}/{total} pts · {cards.length} {cards.length === 1 ? "card" : "cards"}
                </p>
              </div>
              {s.status === "planned" && (
                <Button
                  size="sm"
                  onClick={() => run(() => updateRecord("sprints", s.id, { status: "active" }))}
                >
                  <Play className="mr-1 h-3.5 w-3.5" />
                  Start
                </Button>
              )}
              {s.status === "active" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => run(() => updateRecord("sprints", s.id, { status: "completed" }))}
                >
                  <CheckCheck className="mr-1 h-3.5 w-3.5" />
                  Complete
                </Button>
              )}
              <Button
                size="icon"
                variant="ghost"
                className="text-destructive"
                onClick={() => run(() => deleteRecord("sprints", s.id))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        );
      })}
      {data.sprints.length === 0 && (
        <EmptyState
          icon={<Play className="h-5 w-5" />}
          title="No cycles yet"
          hint="Create a cycle above, fill it from the backlog, then start it to track points burning down."
        />
      )}
    </div>
  );
}

const EPIC_COLORS = ["#515AA6", "#CA7486", "#0D3A69", "#16a34a", "#d97706", "#0891b2"];

export function EpicsPanel({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const [title, setTitle] = useState("");
  const { doneSet } = useColumns(data);
  if (!data) return null;
  return (
    <div className="space-y-5">
      <PanelIntro
        title="Epics"
        description="Group related cards into larger bodies of work and track how much of each is done."
      />

      <form
        className="flex gap-2 rounded-xl border border-border bg-muted/30 p-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          run(() =>
            createRecord("epics", {
              projectId,
              title,
              color: EPIC_COLORS[data.epics.length % EPIC_COLORS.length],
            }),
          );
          setTitle("");
        }}
      >
        <Input
          className="flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
          placeholder="New epic — e.g. Client portal"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Button type="submit">
          <Plus className="mr-1 h-4 w-4" />
          Epic
        </Button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2">
        {data.epics.map((ep) => {
          const cards = data.tasks.filter((t) => t.epicId === ep.id);
          const done = cards.filter((c) => doneSet.has(c.status)).length;
          const pct = cards.length ? (done / cards.length) * 100 : 0;
          return (
            <Card
              key={ep.id}
              className="group overflow-hidden border-l-4"
              style={{ borderLeftColor: ep.color }}
            >
              <CardContent className="flex items-center gap-4 p-4">
                <Ring value={pct} color={ep.color} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 shrink-0" style={{ color: ep.color }} />
                    <p className="truncate font-semibold">{ep.title}</p>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {done}/{cards.length} {cards.length === 1 ? "card" : "cards"} done
                    {cards.length === 0 ? " · no cards yet" : ""}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive opacity-0 transition group-hover:opacity-100"
                  onClick={() => run(() => deleteRecord("epics", ep.id))}
                  aria-label={`Delete ${ep.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {data.epics.length === 0 && (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No epics yet"
          hint="Epics group related cards into larger features so you can track progress across a theme."
        />
      )}
    </div>
  );
}

export function ReleasesPanel({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const [f, setF] = useState({ version: "", name: "", releaseDate: "" });
  const { doneSet } = useColumns(data);
  if (!data) return null;
  return (
    <div className="space-y-5">
      <PanelIntro
        title="Releases"
        description="Collect the cards that ship together in a version and mark it released when it's live."
      />

      <form
        className="grid gap-2 rounded-xl border border-border bg-muted/30 p-2 sm:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.version.trim()) return;
          run(() =>
            createRecord("releases", {
              projectId,
              version: f.version,
              name: f.name || null,
              releaseDate: f.releaseDate || null,
            }),
          );
          setF({ version: "", name: "", releaseDate: "" });
        }}
      >
        <Input
          className="bg-card font-mono"
          placeholder="v1.0.0"
          value={f.version}
          onChange={(e) => setF({ ...f, version: e.target.value })}
        />
        <Input
          className="bg-card"
          placeholder="Name (optional)"
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
        <Input
          type="date"
          className="bg-card"
          value={f.releaseDate}
          onChange={(e) => setF({ ...f, releaseDate: e.target.value })}
        />
        <Button type="submit">
          <Plus className="mr-1 h-4 w-4" />
          Release
        </Button>
      </form>

      {data.releases.map((r) => {
        const cards = data.tasks.filter((t) => t.releaseId === r.id);
        const done = cards.filter((c) => doneSet.has(c.status)).length;
        const pct = cards.length ? (done / cards.length) * 100 : 0;
        const shipped = r.status === "released";
        return (
          <Card key={r.id} className={shipped ? "border-emerald-500/30" : ""}>
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <Ring value={shipped ? 100 : pct} color={shipped ? "#10b981" : "#3b82f6"} />
              <div className="min-w-48 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                    {r.version}
                  </span>
                  {r.name && <span>{r.name}</span>}
                  <StatusBadge value={shipped ? "completed" : r.status} />
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {r.releaseDate ? `Target ${shortDate(r.releaseDate)} · ` : ""}
                  {done}/{cards.length} {cards.length === 1 ? "card" : "cards"} done
                </p>
              </div>
              {!shipped && (
                <Button
                  size="sm"
                  onClick={() => run(() => updateRecord("releases", r.id, { status: "released" }))}
                >
                  <Rocket className="mr-1 h-3.5 w-3.5" />
                  Mark released
                </Button>
              )}
              <Button
                size="icon"
                variant="ghost"
                className="text-destructive"
                onClick={() => run(() => deleteRecord("releases", r.id))}
                aria-label={`Delete ${r.version}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        );
      })}

      {data.releases.length === 0 && (
        <EmptyState
          icon={<Milestone className="h-5 w-5" />}
          title="No releases yet"
          hint="Create a version above, then assign cards to it from the board so you can ship them together."
        />
      )}
    </div>
  );
}

function CardDialog({
  card,
  onClose,
  agile,
}: {
  card: R | null;
  onClose: () => void;
  agile: Agile;
}) {
  const { data, run } = agile;
  const queryClient = useQueryClient();
  const people = useLookup("users", "fullName").data ?? [];
  const [f, setF] = useState<R>({});
  const [comment, setComment] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);
  if (card && card.id !== lastId) {
    setLastId(card.id);
    setF({ ...card, labels: (card.labels ?? []).join(", ") });
  }
  const comments = useTaskComments(card?.id ?? null);
  const nameOf = useMemo(
    () => (id: string) => (people.find((p) => p.id === id)?.fullName as string) ?? "Someone",
    [people],
  );
  const { states, colorByKey, labelByKey } = useColumns(data);
  if (!card || !data) return null;

  // Auto-save a single field change (Plane-style: no explicit Save button).
  const persist = (patch: R) => {
    run(() => updateRecord("tasks", card!.id, patch));
    toast.success("Saved", { duration: 1200 });
  };
  const commit = (patch: R) => {
    setF((prev: R) => ({ ...prev, ...patch }));
    persist(patch);
  };
  // Persist any unsaved edits to free-text fields when the sheet closes, so a
  // last change isn't lost if focus never blurred (e.g. closing with Esc).
  const flushAndClose = () => {
    const patch: R = {};
    const t = (f.title ?? "").trim();
    if (t && t !== card!.title) patch.title = t;
    const d = f.description ?? "";
    if ((d || null) !== (card!.description ?? null)) patch.description = d || null;
    const arr = String(f.labels ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const prevLabels = Array.isArray(card!.labels) ? card!.labels : [];
    if (arr.join("|") !== prevLabels.join("|")) patch.labels = arr;
    const pts = f.storyPoints === "" || f.storyPoints == null ? null : Number(f.storyPoints);
    if (pts !== (card!.storyPoints ?? null)) patch.storyPoints = pts;
    const due = f.dueDate || null;
    if (due !== (card!.dueDate ?? null)) patch.dueDate = due;
    if (Object.keys(patch).length) run(() => updateRecord("tasks", card!.id, patch));
    onClose();
  };

  // Property row: icon + label on the left, a borderless control that reads as
  // plain text and only reveals its picker on hover / click.
  const propTrigger =
    "flex h-8 w-full items-center justify-start gap-2 rounded-md border border-transparent bg-transparent px-2 text-[13px] font-medium shadow-none transition hover:border-border hover:bg-muted/50 focus:ring-0 focus:ring-offset-0 data-[placeholder]:text-muted-foreground [&>svg:last-child]:opacity-0 hover:[&>svg:last-child]:opacity-60";

  const PropRow = ({
    icon,
    label,
    children,
  }: {
    icon: ReactNode;
    label: string;
    children: ReactNode;
  }) => (
    <div className="grid grid-cols-[108px_1fr] items-center gap-1 py-0.5">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );

  const addComment = async () => {
    if (!comment.trim()) return;
    try {
      await createRecord("task-comments", { taskId: card.id, body: comment });
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["comments", card.id] });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not post comment");
    }
  };

  const avatar = (name?: string) =>
    name ? (
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary">
        {name
          .split(" ")
          .map((s) => s[0])
          .slice(0, 2)
          .join("")}
      </span>
    ) : null;

  return (
    <Dialog open={!!card} onOpenChange={(o) => !o && flushAndClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            {typeIcon[f.issueType]}
            <span className="font-mono">#{String(card.id).slice(-4).toUpperCase()}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-6 md:grid-cols-[1fr_17rem]">
          {/* Content pane */}
          <div className="min-w-0 space-y-4">
            <Input
              value={f.title ?? ""}
              onChange={(e) => setF({ ...f, title: e.target.value })}
              onBlur={() => {
                const t = (f.title ?? "").trim();
                if (t && t !== card.title) persist({ title: t });
              }}
              placeholder="Issue title"
              className="h-auto border-0 bg-transparent px-0 py-0 text-lg font-semibold shadow-none focus-visible:ring-0"
            />
            <div>
              <Label className="text-xs text-muted-foreground">Description</Label>
              <Textarea
                rows={5}
                value={f.description ?? ""}
                onChange={(e) => setF({ ...f, description: e.target.value })}
                onBlur={() => {
                  const d = f.description ?? "";
                  if ((d || null) !== (card.description ?? null))
                    persist({ description: d || null });
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Add a description or acceptance criteria… (⌘/Ctrl+Enter to save)"
                className="mt-1 resize-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
              />
            </div>

            {/* Comments */}
            <div className="space-y-2 border-t pt-3">
              <p className="flex items-center gap-1 text-sm font-semibold">
                <MessageSquare className="h-4 w-4" />
                Comments
              </p>
              {(comments.data ?? []).map((c) => (
                <div key={c.id} className="rounded-md bg-muted/50 p-2 text-sm">
                  <p className="text-xs text-muted-foreground">
                    {nameOf(c.createdBy ?? "")} · {shortDate(c.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap">{c.body}</p>
                </div>
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="Write a comment…"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addComment()}
                />
                <Button variant="outline" onClick={addComment}>
                  Post
                </Button>
              </div>
            </div>
          </div>

          {/* Properties pane */}
          <aside className="space-y-0.5 md:border-l md:pl-5">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Properties
            </p>

            <PropRow icon={<CircleDashed className="h-3.5 w-3.5" />} label="State">
              <Select value={f.status} onValueChange={(v) => commit({ status: v })}>
                <SelectTrigger className={propTrigger}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {states.map((v) => (
                    <SelectItem key={v} value={v}>
                      <span className="flex items-center gap-2">
                        <Dot color={colorByKey[v]} />
                        {labelByKey[v] ?? humanize(v)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropRow>

            <PropRow icon={<Flag className="h-3.5 w-3.5" />} label="Priority">
              <Select value={f.priority} onValueChange={(v) => commit({ priority: v })}>
                <SelectTrigger className={propTrigger}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      <span className="flex items-center gap-2">
                        <PriorityIcon value={p} />
                        {humanize(p)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropRow>

            <PropRow icon={<User className="h-3.5 w-3.5" />} label="Assignee">
              <Select
                value={f.assigneeId ?? "__none__"}
                onValueChange={(v) => commit({ assigneeId: v === "__none__" ? null : v })}
              >
                <SelectTrigger className={propTrigger}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">Unassigned</span>
                  </SelectItem>
                  {people.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      <span className="flex items-center gap-2">
                        {avatar(p.fullName as string)}
                        {p.fullName as string}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropRow>

            <PropRow icon={<Tag className="h-3.5 w-3.5" />} label="Type">
              <Select value={f.issueType} onValueChange={(v) => commit({ issueType: v })}>
                <SelectTrigger className={propTrigger}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ISSUE_TYPES.map((v) => (
                    <SelectItem key={v} value={v}>
                      <span className="flex items-center gap-2">
                        {typeIcon[v]}
                        {humanize(v)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropRow>

            <PropRow icon={<Layers className="h-3.5 w-3.5" />} label="Epic">
              <Select
                value={f.epicId ?? "__none__"}
                onValueChange={(v) => commit({ epicId: v === "__none__" ? null : v })}
              >
                <SelectTrigger className={propTrigger}>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">None</span>
                  </SelectItem>
                  {data.epics.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: e.color }} />
                        {e.title}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropRow>

            <PropRow icon={<Play className="h-3.5 w-3.5" />} label="Sprint">
              <Select
                value={f.sprintId ?? "__none__"}
                onValueChange={(v) => commit({ sprintId: v === "__none__" ? null : v })}
              >
                <SelectTrigger className={propTrigger}>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">None</span>
                  </SelectItem>
                  {data.sprints.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropRow>

            <PropRow icon={<Milestone className="h-3.5 w-3.5" />} label="Release">
              <Select
                value={f.releaseId ?? "__none__"}
                onValueChange={(v) => commit({ releaseId: v === "__none__" ? null : v })}
              >
                <SelectTrigger className={propTrigger}>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">None</span>
                  </SelectItem>
                  {data.releases.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropRow>

            <PropRow icon={<Hash className="h-3.5 w-3.5" />} label="Points">
              <Input
                type="number"
                value={f.storyPoints ?? ""}
                onChange={(e) => setF({ ...f, storyPoints: e.target.value })}
                onBlur={(e) => {
                  const raw = String(e.target.value).trim();
                  commit({ storyPoints: raw === "" ? null : Number(raw) });
                }}
                placeholder="—"
                className="h-8 border-transparent bg-transparent px-2 text-[13px] font-medium shadow-none hover:border-border hover:bg-muted/50 focus-visible:ring-0"
              />
            </PropRow>

            <PropRow icon={<Calendar className="h-3.5 w-3.5" />} label="Due date">
              <Input
                type="date"
                value={f.dueDate ?? ""}
                onChange={(e) => setF({ ...f, dueDate: e.target.value })}
                onBlur={() => commit({ dueDate: f.dueDate || null })}
                className="h-8 border-transparent bg-transparent px-2 text-[13px] font-medium shadow-none hover:border-border hover:bg-muted/50 focus-visible:ring-0"
              />
            </PropRow>

            <PropRow icon={<Tag className="h-3.5 w-3.5" />} label="Labels">
              <Input
                value={f.labels ?? ""}
                onChange={(e) => setF({ ...f, labels: e.target.value })}
                onBlur={() => {
                  const arr = String(f.labels ?? "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  setF((p: R) => ({ ...p, labels: arr.join(", ") }));
                  persist({ labels: arr });
                }}
                placeholder="frontend, api"
                className="h-8 border-transparent bg-transparent px-2 text-[13px] font-medium shadow-none hover:border-border hover:bg-muted/50 focus-visible:ring-0"
              />
            </PropRow>

            <div className="pt-3">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-destructive hover:text-destructive"
                onClick={() => {
                  run(() => deleteRecord("tasks", card.id));
                  onClose();
                }}
              >
                <Trash2 className="mr-1 h-4 w-4" />
                Delete issue
              </Button>
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type Draft = {
  refined_story: string;
  acceptance_criteria: string[];
  story_points: number;
  rationale: string;
  risks: string[];
};

function AiStoryDrafter({
  projectId,
  projectType,
  agile,
}: {
  projectId: string;
  projectType: string | null;
  agile: Agile;
}) {
  const draftFn = useServerFn(draftStoryFn);
  const [open, setOpen] = useState(false);
  const [story, setStory] = useState("");
  const [context, setContext] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [points, setPoints] = useState("");
  const [criteria, setCriteria] = useState("");

  const generate = async () => {
    if (story.trim().length < 5) return setErr("Describe the story in a sentence or two.");
    setBusy(true);
    setErr(null);
    setDraft(null);
    try {
      const r = await draftFn({ data: { story, projectType, context: context || null } });
      if (!r.ok) return setErr(r.error);
      setDraft(r.draft);
      setPoints(String(r.draft.story_points));
      setCriteria(r.draft.acceptance_criteria.map((c: string) => `- ${c}`).join("\n"));
    } catch {
      setErr("AI drafting failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const add = () => {
    if (!draft) return;
    const description = `${draft.refined_story}\n\nAcceptance criteria:\n${criteria}${draft.risks.length ? `\n\nRisks / questions:\n${draft.risks.map((r) => `- ${r}`).join("\n")}` : ""}`;
    agile.run(() =>
      createRecord("tasks", {
        projectId,
        title: draft.refined_story.slice(0, 200),
        description,
        issueType: "story",
        storyPoints: points ? Number(points) : null,
        status: "backlog",
        priority: "medium",
        position: agile.data?.tasks.length ?? 0,
      }),
    );
    toast.success("Story added to the backlog");
    setOpen(false);
    setStory("");
    setContext("");
    setDraft(null);
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Wand2 className="mr-1 h-4 w-4" />
        Draft a story with AI
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>AI story assistant</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">Backlog story</Label>
            <Textarea
              rows={3}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="e.g. Clients should be able to pay invoices online with mobile money"
            />
            <Label className="text-xs">Extra context (optional)</Label>
            <Input
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Tech stack, constraints, who the users are…"
            />
            <Button onClick={generate} disabled={busy}>
              {busy ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="mr-1 h-4 w-4" />
              )}
              {busy ? "Drafting…" : draft ? "Draft again" : "Draft criteria & points"}
            </Button>
            {err && <p className="text-sm text-destructive">{err}</p>}
          </div>
          {draft && (
            <div className="space-y-3 border-t pt-3">
              <p className="text-sm font-medium">{draft.refined_story}</p>
              <div className="space-y-1">
                <Label className="text-xs">Acceptance criteria (edit before adding)</Label>
                <Textarea rows={7} value={criteria} onChange={(e) => setCriteria(e.target.value)} />
              </div>
              <div className="flex items-end gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Suggested points</Label>
                  <Input
                    className="w-24"
                    type="number"
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                  />
                </div>
                <p className="flex-1 text-xs text-muted-foreground">{draft.rationale}</p>
              </div>
              {draft.risks.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-muted-foreground">
                  {draft.risks.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-muted-foreground">
                AI-generated — review before committing.
              </p>
              <Button onClick={add} className="w-full">
                <Plus className="mr-1 h-4 w-4" />
                Add to backlog
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
