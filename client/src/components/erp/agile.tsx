import { useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bug, BookOpen, CheckSquare, FlaskConical, Wrench, Plus, Trash2, Play, CheckCheck, Rocket, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Sheet as Dialog,
  SheetContent as DialogContent,
  SheetHeader as DialogHeader,
  SheetTitle as DialogTitle,
} from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/erp/data-page";
import { createRecord, deleteRecord, updateRecord, useLookup } from "@/features/records";
import { useAgile, useTaskComments } from "@/features/projects";
import { humanize, shortDate, PRIORITIES } from "@/lib/erp";
import { useServerFn } from "@tanstack/react-start";
import { Wand2, Loader2 } from "lucide-react";
import { draftStoryFn } from "@/lib/ai/story-assist.functions";

type R = Record<string, any>;

export const BOARD_COLUMNS = ["todo", "in_progress", "review", "blocked", "done"];
export const ISSUE_TYPES = ["story", "task", "bug", "spike", "chore"];

const typeIcon: Record<string, ReactNode> = {
  story: <BookOpen className="h-3.5 w-3.5 text-emerald-600" />,
  task: <CheckSquare className="h-3.5 w-3.5 text-primary" />,
  bug: <Bug className="h-3.5 w-3.5 text-destructive" />,
  spike: <FlaskConical className="h-3.5 w-3.5 text-amber-600" />,
  chore: <Wrench className="h-3.5 w-3.5 text-muted-foreground" />,
};

type Agile = ReturnType<typeof useAgile>;

export { useAgile };

function CardTile({ t, epics, people, onOpen, draggable = true }: { t: R; epics: R[]; people: R[]; onOpen: () => void; draggable?: boolean }) {
  const epic = epics.find((e) => e.id === t.epicId);
  const who = people.find((p) => p.id === t.assigneeId)?.fullName as string | undefined;
  return (
    <button
      type="button"
      draggable={draggable}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
      onClick={onOpen}
      className="w-full rounded-md border bg-card p-2.5 text-left text-sm shadow-sm transition hover:border-primary/50"
    >
      {epic && (
        <span className="mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground" style={{ background: epic.color }}>
          {epic.title}
        </span>
      )}
      <p className="font-medium leading-snug">{t.title}</p>
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        {typeIcon[t.issueType]}
        <StatusBadge value={t.priority} />
        {t.labels?.slice(0, 2).map((l: string) => (
          <Badge key={l} variant="secondary" className="text-[10px]">{l}</Badge>
        ))}
        <span className="ml-auto flex items-center gap-2">
          {who && <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary">{who.split(" ").map((s: string) => s[0]).slice(0, 2).join("")}</span>}
          {t.storyPoints != null && <span className="rounded-full bg-muted px-1.5 font-mono">{t.storyPoints}</span>}
        </span>
      </div>
    </button>
  );
}

export function AgileBoard({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const people = useLookup("users", "fullName").data ?? [];
  const active = data?.sprints.find((s) => s.status === "active");
  const [sprintFilter, setSprintFilter] = useState<string>("auto");
  const [epicFilter, setEpicFilter] = useState("all");
  const [open, setOpen] = useState<R | null>(null);
  const [quick, setQuick] = useState("");
  if (!data) return null;

  const sprintId = sprintFilter === "auto" ? active?.id ?? "all" : sprintFilter;
  const cards = data.tasks.filter(
    (t) => t.status !== "backlog" && (sprintId === "all" || t.sprintId === sprintId) && (epicFilter === "all" || t.epicId === epicFilter),
  );
  const done = cards.filter((c) => c.status === "done");
  const pts = (l: R[]) => l.reduce((s, c) => s + (c.storyPoints ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={sprintFilter} onValueChange={setSprintFilter}>
          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">{active ? `Active: ${active.name}` : "Active sprint (none)"}</SelectItem>
            <SelectItem value="all">All cards</SelectItem>
            {data.sprints.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {humanize(s.status)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={epicFilter} onValueChange={setEpicFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All epics</SelectItem>
            {data.epics.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="ml-auto text-xs text-muted-foreground">
          {done.length}/{cards.length} cards · {pts(done)}/{pts(cards)} points
        </span>
      </div>
      {active && sprintId === active.id && (
        <div className="rounded-md border bg-muted/30 p-3 text-sm">
          <span className="font-semibold">{active.name}</span>
          {active.goal && <span className="text-muted-foreground"> — {active.goal}</span>}
          <span className="ml-2 text-xs text-muted-foreground">{shortDate(active.startDate)} → {shortDate(active.endDate)}</span>
          <Progress className="mt-2 h-1.5" value={pts(cards) ? (pts(done) / pts(cards)) * 100 : 0} />
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!quick.trim()) return;
          run(() => createRecord("tasks", { projectId, title: quick, status: "todo", priority: "medium", issueType: "task", sprintId: sprintId !== "all" ? sprintId : null, epicId: epicFilter !== "all" ? epicFilter : null, position: data.tasks.length }));
          setQuick("");
        }}
      >
        <Input placeholder="Add a card to To do…" value={quick} onChange={(e) => setQuick(e.target.value)} />
        <Button type="submit"><Plus className="mr-1 h-4 w-4" />Card</Button>
      </form>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {BOARD_COLUMNS.map((col) => {
          const list = cards.filter((c) => c.status === col);
          return (
            <div
              key={col}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const id = e.dataTransfer.getData("text/plain");
                if (id) run(() => updateRecord("tasks", id, { status: col }));
              }}
              className="flex w-64 shrink-0 flex-col rounded-lg bg-muted/50 p-2"
            >
              <div className="mb-2 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {humanize(col)} <span className="font-mono">{list.length}</span>
              </div>
              <div className="flex min-h-24 flex-col gap-2">
                {list.map((t) => <CardTile key={t.id} t={t} epics={data.epics} people={people} onOpen={() => setOpen(t)} />)}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Drag cards between columns. Click a card for details and comments.</p>
      <CardDialog card={open} onClose={() => setOpen(null)} agile={agile} />
    </div>
  );
}

export function Backlog({ projectId, agile, projectType }: { projectId: string; agile: Agile; projectType?: string | null }) {
  const { data, run } = agile;
  const people = useLookup("users", "fullName").data ?? [];
  const [open, setOpen] = useState<R | null>(null);
  const [f, setF] = useState({ title: "", issueType: "story", storyPoints: "" });
  if (!data) return null;
  const openSprints = data.sprints.filter((s) => s.status !== "completed");
  const groups = [...openSprints.map((s) => ({ id: s.id as string | null, name: `${s.name} · ${humanize(s.status)}` })), { id: null as string | null, name: "Backlog" }];

  return (
    <div className="space-y-4">
      <AiStoryDrafter projectId={projectId} projectType={projectType ?? null} agile={agile} />
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim()) return;
          run(() => createRecord("tasks", { projectId, title: f.title, issueType: f.issueType, storyPoints: f.storyPoints ? Number(f.storyPoints) : null, status: "backlog", priority: "medium", position: data.tasks.length }));
          setF({ ...f, title: "", storyPoints: "" });
        }}
      >
        <Input className="min-w-48 flex-1" placeholder="New backlog item — e.g. As a client I can reset my password" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <Select value={f.issueType} onValueChange={(v) => setF({ ...f, issueType: v })}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>{ISSUE_TYPES.map((t) => <SelectItem key={t} value={t}>{humanize(t)}</SelectItem>)}</SelectContent>
        </Select>
        <Input className="w-24" type="number" placeholder="Points" value={f.storyPoints} onChange={(e) => setF({ ...f, storyPoints: e.target.value })} />
        <Button type="submit"><Plus className="mr-1 h-4 w-4" />Add</Button>
      </form>
      {groups.map((g) => {
        const list = data.tasks.filter((t) => (t.sprintId ?? null) === g.id && t.status !== "done");
        const pts = list.reduce((s, c) => s + (c.storyPoints ?? 0), 0);
        return (
          <div
            key={g.id ?? "backlog"}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const id = e.dataTransfer.getData("text/plain");
              if (!id) return;
              const t = data.tasks.find((x) => x.id === id);
              const status = g.id ? (t?.status === "backlog" ? "todo" : t?.status) : "backlog";
              run(() => updateRecord("tasks", id, { sprintId: g.id, status }));
            }}
            className="rounded-lg border"
          >
            <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2 text-sm font-semibold">
              {g.name}
              <span className="text-xs font-normal text-muted-foreground">{list.length} items · {pts} pts</span>
            </div>
            <div className="grid gap-2 p-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((t) => <CardTile key={t.id} t={t} epics={data.epics} people={people} onOpen={() => setOpen(t)} />)}
              {list.length === 0 && <p className="px-1 py-2 text-xs text-muted-foreground">Drag items here.</p>}
            </div>
          </div>
        );
      })}
      <CardDialog card={open} onClose={() => setOpen(null)} agile={agile} />
    </div>
  );
}

export function SprintsPanel({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const [f, setF] = useState({ name: "", goal: "", startDate: "", endDate: "" });
  if (!data) return null;
  return (
    <div className="space-y-4">
      <form
        className="grid gap-2 sm:grid-cols-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.name.trim()) return;
          run(() => createRecord("sprints", { projectId, name: f.name, goal: f.goal || null, startDate: f.startDate || null, endDate: f.endDate || null }));
          setF({ name: "", goal: "", startDate: "", endDate: "" });
        }}
      >
        <Input placeholder={`Sprint ${data.sprints.length + 1}`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input className="sm:col-span-2" placeholder="Sprint goal" value={f.goal} onChange={(e) => setF({ ...f, goal: e.target.value })} />
        <div className="flex gap-2 sm:col-span-2">
          <Input type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} />
          <Input type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} />
          <Button type="submit"><Plus className="h-4 w-4" /></Button>
        </div>
      </form>
      {data.sprints.map((s) => {
        const cards = data.tasks.filter((t) => t.sprintId === s.id);
        const total = cards.reduce((a, c) => a + (c.storyPoints ?? 0), 0);
        const done = cards.filter((c) => c.status === "done").reduce((a, c) => a + (c.storyPoints ?? 0), 0);
        return (
          <Card key={s.id}>
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-48 flex-1">
                <p className="font-semibold">{s.name} <StatusBadge value={s.status === "planned" ? "pending" : s.status === "active" ? "in_progress" : "completed"} /></p>
                <p className="text-xs text-muted-foreground">{s.goal ?? "No goal set"} · {shortDate(s.startDate)} → {shortDate(s.endDate)}</p>
                <Progress className="mt-2 h-1.5" value={total ? (done / total) * 100 : 0} />
                <p className="mt-1 text-xs text-muted-foreground">{done}/{total} points · {cards.length} cards</p>
              </div>
              {s.status === "planned" && <Button size="sm" onClick={() => run(() => updateRecord("sprints", s.id, { status: "active" }))}><Play className="mr-1 h-3.5 w-3.5" />Start</Button>}
              {s.status === "active" && <Button size="sm" variant="outline" onClick={() => run(() => updateRecord("sprints", s.id, { status: "completed" }))}><CheckCheck className="mr-1 h-3.5 w-3.5" />Complete</Button>}
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => run(() => deleteRecord("sprints", s.id))}><Trash2 className="h-4 w-4" /></Button>
            </CardContent>
          </Card>
        );
      })}
      {data.sprints.length === 0 && <p className="text-sm text-muted-foreground">No sprints yet. Create one, fill it from the backlog, then start it.</p>}
    </div>
  );
}

const EPIC_COLORS = ["#515AA6", "#CA7486", "#0D3A69", "#16a34a", "#d97706", "#0891b2"];

export function EpicsPanel({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const [title, setTitle] = useState("");
  if (!data) return null;
  return (
    <div className="space-y-4">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; run(() => createRecord("epics", { projectId, title, color: EPIC_COLORS[data.epics.length % EPIC_COLORS.length] })); setTitle(""); }}>
        <Input placeholder="New epic — e.g. Client portal" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit"><Plus className="mr-1 h-4 w-4" />Epic</Button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.epics.map((ep) => {
          const cards = data.tasks.filter((t) => t.epicId === ep.id);
          const done = cards.filter((c) => c.status === "done").length;
          return (
            <Card key={ep.id} className="border-l-4" style={{ borderLeftColor: ep.color }}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{ep.title}</p>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => run(() => deleteRecord("epics", ep.id))}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
                <Progress className="h-1.5" value={cards.length ? (done / cards.length) * 100 : 0} />
                <p className="text-xs text-muted-foreground">{done}/{cards.length} cards done</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {data.epics.length === 0 && <p className="text-sm text-muted-foreground">Epics group related cards into larger features.</p>}
    </div>
  );
}

export function ReleasesPanel({ projectId, agile }: { projectId: string; agile: Agile }) {
  const { data, run } = agile;
  const [f, setF] = useState({ version: "", name: "", releaseDate: "" });
  if (!data) return null;
  return (
    <div className="space-y-4">
      <form className="grid gap-2 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); if (!f.version.trim()) return; run(() => createRecord("releases", { projectId, version: f.version, name: f.name || null, releaseDate: f.releaseDate || null })); setF({ version: "", name: "", releaseDate: "" }); }}>
        <Input placeholder="Version — v1.0.0" value={f.version} onChange={(e) => setF({ ...f, version: e.target.value })} />
        <Input placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input type="date" value={f.releaseDate} onChange={(e) => setF({ ...f, releaseDate: e.target.value })} />
        <Button type="submit"><Plus className="mr-1 h-4 w-4" />Release</Button>
      </form>
      {data.releases.map((r) => {
        const cards = data.tasks.filter((t) => t.releaseId === r.id);
        const done = cards.filter((c) => c.status === "done").length;
        return (
          <Card key={r.id}>
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-48 flex-1">
                <p className="font-semibold"><span className="font-mono">{r.version}</span> {r.name} <StatusBadge value={r.status === "released" ? "completed" : r.status} /></p>
                <p className="text-xs text-muted-foreground">Target {shortDate(r.releaseDate)} · {done}/{cards.length} cards done</p>
                <Progress className="mt-2 h-1.5" value={cards.length ? (done / cards.length) * 100 : 0} />
              </div>
              {r.status !== "released" && <Button size="sm" onClick={() => run(() => updateRecord("releases", r.id, { status: "released" }))}><Rocket className="mr-1 h-3.5 w-3.5" />Mark released</Button>}
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => run(() => deleteRecord("releases", r.id))}><Trash2 className="h-4 w-4" /></Button>
            </CardContent>
          </Card>
        );
      })}
      {data.releases.length === 0 && <p className="text-sm text-muted-foreground">Releases collect the cards that ship together in a version.</p>}
    </div>
  );
}

function CardDialog({ card, onClose, agile }: { card: R | null; onClose: () => void; agile: Agile }) {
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
  const nameOf = useMemo(() => (id: string) => (people.find((p) => p.id === id)?.fullName as string) ?? "Someone", [people]);
  if (!card || !data) return null;

  const pick = (key: string, label: string, options: { v: string; l: string }[], allowNone = true) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Select value={f[key] ?? "none"} onValueChange={(v) => setF({ ...f, [key]: v === "none" ? null : v })}>
        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
        <SelectContent>
          {allowNone && <SelectItem value="none">None</SelectItem>}
          {options.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );

  const save = () => {
    run(() =>
      updateRecord("tasks", card.id, {
        title: f.title, description: f.description || null, status: f.status, priority: f.priority, issueType: f.issueType,
        storyPoints: f.storyPoints === "" || f.storyPoints == null ? null : Number(f.storyPoints),
        epicId: f.epicId, sprintId: f.sprintId, releaseId: f.releaseId, assigneeId: f.assigneeId, dueDate: f.dueDate || null,
        labels: String(f.labels ?? "").split(",").map((s) => s.trim()).filter(Boolean),
      }),
    );
    toast.success("Card saved");
    onClose();
  };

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

  return (
    <Dialog open={!!card} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle className="flex items-center gap-2">{typeIcon[f.issueType]} Card details</DialogTitle></DialogHeader>
        <Input value={f.title ?? ""} onChange={(e) => setF({ ...f, title: e.target.value })} className="text-base font-semibold" />
        <div className="grid gap-3 sm:grid-cols-3">
          {pick("issueType", "Type", ISSUE_TYPES.map((v) => ({ v, l: humanize(v) })), false)}
          {pick("status", "Status", ["backlog", ...BOARD_COLUMNS].map((v) => ({ v, l: humanize(v) })), false)}
          {pick("priority", "Priority", PRIORITIES.map((v) => ({ v, l: humanize(v) })), false)}
          {pick("assigneeId", "Assignee", people.map((p) => ({ v: p.id, l: (p.fullName as string) ?? "Unnamed" })))}
          {pick("epicId", "Epic", data.epics.map((e) => ({ v: e.id, l: e.title })))}
          {pick("sprintId", "Sprint", data.sprints.map((s) => ({ v: s.id, l: s.name })))}
          {pick("releaseId", "Release", data.releases.map((r) => ({ v: r.id, l: r.version })))}
          <div className="space-y-1"><Label className="text-xs">Story points</Label><Input type="number" value={f.storyPoints ?? ""} onChange={(e) => setF({ ...f, storyPoints: e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">Due date</Label><Input type="date" value={f.dueDate ?? ""} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></div>
        </div>
        <div className="space-y-1"><Label className="text-xs">Labels (comma separated)</Label><Input value={f.labels ?? ""} onChange={(e) => setF({ ...f, labels: e.target.value })} placeholder="frontend, api" /></div>
        <div className="space-y-1"><Label className="text-xs">Description / acceptance criteria</Label><Textarea rows={4} value={f.description ?? ""} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <div className="flex justify-between gap-2">
          <Button variant="ghost" className="text-destructive" onClick={() => { run(() => deleteRecord("tasks", card.id)); onClose(); }}><Trash2 className="mr-1 h-4 w-4" />Delete</Button>
          <Button onClick={save}>Save card</Button>
        </div>
        <div className="space-y-2 border-t pt-3">
          <p className="flex items-center gap-1 text-sm font-semibold"><MessageSquare className="h-4 w-4" />Comments</p>
          {(comments.data ?? []).map((c) => (
            <div key={c.id} className="rounded-md bg-muted/50 p-2 text-sm">
              <p className="text-xs text-muted-foreground">{nameOf(c.createdBy ?? "")} · {shortDate(c.createdAt)}</p>
              <p className="whitespace-pre-wrap">{c.body}</p>
            </div>
          ))}
          <div className="flex gap-2">
            <Input placeholder="Write a comment…" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addComment()} />
            <Button variant="outline" onClick={addComment}>Post</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


type Draft = { refined_story: string; acceptance_criteria: string[]; story_points: number; rationale: string; risks: string[] };

function AiStoryDrafter({ projectId, projectType, agile }: { projectId: string; projectType: string | null; agile: Agile }) {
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
    setBusy(true); setErr(null); setDraft(null);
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
    agile.run(() => createRecord("tasks", {
      projectId, title: draft.refined_story.slice(0, 200), description, issueType: "story",
      storyPoints: points ? Number(points) : null, status: "backlog", priority: "medium", position: agile.data?.tasks.length ?? 0,
    }));
    toast.success("Story added to the backlog");
    setOpen(false); setStory(""); setContext(""); setDraft(null);
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><Wand2 className="mr-1 h-4 w-4" />Draft a story with AI</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>AI story assistant</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs">Backlog story</Label>
            <Textarea rows={3} value={story} onChange={(e) => setStory(e.target.value)} placeholder="e.g. Clients should be able to pay invoices online with mobile money" />
            <Label className="text-xs">Extra context (optional)</Label>
            <Input value={context} onChange={(e) => setContext(e.target.value)} placeholder="Tech stack, constraints, who the users are…" />
            <Button onClick={generate} disabled={busy}>{busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Wand2 className="mr-1 h-4 w-4" />}{busy ? "Drafting…" : draft ? "Draft again" : "Draft criteria & points"}</Button>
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
                <div className="space-y-1"><Label className="text-xs">Suggested points</Label><Input className="w-24" type="number" value={points} onChange={(e) => setPoints(e.target.value)} /></div>
                <p className="flex-1 text-xs text-muted-foreground">{draft.rationale}</p>
              </div>
              {draft.risks.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-muted-foreground">{draft.risks.map((r) => <li key={r}>{r}</li>)}</ul>
              )}
              <p className="text-[11px] text-muted-foreground">AI-generated — review before committing.</p>
              <Button onClick={add} className="w-full"><Plus className="mr-1 h-4 w-4" />Add to backlog</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
