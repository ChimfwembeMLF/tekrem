import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Wand2,
  ExternalLink,
  Flag,
  Kanban,
  ListTodo,
  RefreshCw,
  Layers,
  Milestone,
  BookText,
  LayoutDashboard,
  ChevronRight,
  Receipt,
  Wallet,
  Clock,
  TrendingUp,
  Target,
  CheckCircle2,
  Gauge,
  ListChecks,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/erp/data-page";
import {
  createRecord,
  deleteRecord,
  getRecord,
  listRecords,
  updateRecord,
} from "@/features/records";
import { ApiError } from "@/lib/api-client";
import { humanize, money, shortDate, PHASE_TEMPLATES } from "@/lib/erp";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAgile,
  AgileBoard,
  Backlog,
  SprintsPanel,
  EpicsPanel,
  ReleasesPanel,
} from "@/components/erp/agile";
import { ProjectDocs } from "@/components/erp/project-docs";
import { ProjectTeam } from "@/components/erp/project-team";
import { GithubConnect } from "@/components/erp/github-connect";

const HOURLY_COST = 150;

export const Route = createFileRoute("/_authenticated/app/projects/$id")({
  head: () => ({
    meta: [
      { title: "Project workspace — Tekrem" },
      { name: "description", content: "Phases, milestones, tasks and time for one project." },
    ],
  }),
  component: ProjectWorkspace,
});

function ProjectWorkspace() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["project-ws", id] });
    qc.invalidateQueries({ queryKey: ["agile", id] });
  };

  const q = useQuery({
    queryKey: ["project-ws", id],
    queryFn: async () => {
      const [p, ph, ms, tk, ts, inv, ex] = await Promise.all([
        getRecord("projects", id, { include: ["client"] }),
        listRecords("project-phases", {
          projectId: id,
          sort: "position",
          order: "ASC",
          take: 1000,
        }),
        listRecords("project-milestones", {
          projectId: id,
          sort: "dueDate",
          order: "ASC",
          take: 1000,
        }),
        listRecords("tasks", { projectId: id, sort: "position", order: "ASC", take: 1000 }),
        // timesheets land in US3; tolerate the endpoint being absent until then.
        listRecords("timesheets", {
          projectId: id,
          fields: ["hours", "billable"],
          take: 1000,
        }).catch(() => ({ data: [] as any[] })),
        listRecords("invoices", {
          projectId: id,
          fields: ["total", "amountPaid", "status"],
          take: 1000,
        }),
        listRecords("expenses", { projectId: id, fields: ["amount"], take: 1000 }),
      ]);
      return {
        project: p as any,
        phases: ph.data,
        milestones: ms.data,
        tasks: tk.data,
        time: ts.data,
        invoices: inv.data,
        expenses: ex.data,
      };
    },
  });

  const agile = useAgile(id);
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: refresh,
    onError: (error: unknown) =>
      toast.error(error instanceof ApiError ? error.message : "Could not save"),
  });

  const [phaseName, setPhaseName] = useState("");
  const [ms, setMs] = useState({ title: "", dueDate: "", billingAmount: "" });
  const [task, setTask] = useState({ title: "", phaseId: "" });

  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (q.error || !q.data?.project)
    return <p className="text-sm text-destructive">Project not found.</p>;
  const { project, phases, milestones, tasks, time } = q.data;

  const liveInv = q.data.invoices.filter((i: any) => i.status !== "void" && i.status !== "draft");
  const fin = {
    invoiced: liveInv.reduce((s: number, i: any) => s + Number(i.total), 0),
    paid: liveInv.reduce((s: number, i: any) => s + Number(i.amountPaid), 0),
    expenses: q.data.expenses.reduce((s: number, e: any) => s + Number(e.amount), 0),
    labour: 0,
  };
  const hours = time.reduce((s: number, t: any) => s + Number(t.hours), 0);
  const billable = time
    .filter((t: any) => t.billable)
    .reduce((s: number, t: any) => s + Number(t.hours), 0);
  fin.labour = hours * HOURLY_COST;
  const doneTasks = tasks.filter((t: any) => t.status === "done").length;
  const doneMs = milestones.filter((m: any) => m.completed).length;

  const applyTemplate = () => {
    const names = PHASE_TEMPLATES[project.projectType] ?? PHASE_TEMPLATES.hybrid;
    run.mutate(() =>
      Promise.all(
        names.map((name, i) =>
          createRecord("project-phases", { projectId: id, name, position: i }),
        ),
      ),
    );
    toast.success("Standard phases added");
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-border pb-4">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/app/projects" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="h-3 w-3" /> Projects
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="font-mono">{project.code}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-primary/10 text-primary">
              <Kanban className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold leading-tight tracking-tight">
                {project.name}
              </h1>
              <p className="text-xs text-muted-foreground">
                {humanize(project.projectType)} · {project.client?.name ?? "No client"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <StatusBadge value={project.status} />
            <StatusBadge value={project.health} />
          </div>
        </div>
      </div>

      <Tabs defaultValue="board" orientation="vertical" className="flex flex-col gap-6 md:flex-row">
        <TabsList className="flex h-auto w-full shrink-0 flex-row flex-wrap items-stretch justify-start gap-0.5 bg-transparent p-0 md:w-48 md:flex-col">
          {[
            { value: "board", label: "Work items", icon: Kanban },
            { value: "backlog", label: "Backlog", icon: ListTodo },
            { value: "sprints", label: "Cycles", icon: RefreshCw },
            { value: "epics", label: "Epics", icon: Layers },
            { value: "releases", label: "Releases", icon: Milestone },
            { value: "pages", label: "Pages", icon: BookText },
            { value: "team", label: "Team", icon: Users },
            { value: "overview", label: "Overview", icon: LayoutDashboard },
          ].map((it) => (
            <TabsTrigger
              key={it.value}
              value={it.value}
              className="w-full justify-start gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=active]:shadow-none"
            >
              <it.icon className="h-4 w-4" />
              {it.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="min-w-0 flex-1">
          <TabsContent value="board" className="mt-0">
            <AgileBoard projectId={id} agile={agile} />
          </TabsContent>
          <TabsContent value="backlog" className="mt-0">
            <Backlog projectId={id} agile={agile} projectType={project.projectType} />
          </TabsContent>
          <TabsContent value="sprints" className="mt-0">
            <SprintsPanel projectId={id} agile={agile} />
          </TabsContent>
          <TabsContent value="epics" className="mt-0">
            <EpicsPanel projectId={id} agile={agile} />
          </TabsContent>
          <TabsContent value="releases" className="mt-0">
            <ReleasesPanel projectId={id} agile={agile} />
          </TabsContent>
          <TabsContent value="pages" className="mt-0 space-y-4">
            <GithubConnect projectId={id} onChange={refresh} />
            <ProjectDocs
              projectId={id}
              projectName={project.name}
              meta={{
                code: project.code,
                type: project.projectType,
                status: project.status,
                health: project.health,
                client: project.client?.name ?? null,
              }}
            />
          </TabsContent>
          <TabsContent value="team" className="mt-0">
            <ProjectTeam projectId={id} />
          </TabsContent>
          <TabsContent value="overview" className="mt-0 space-y-6">
            {/* Hero: overall progress + delivery facts + environment links */}
            <Card>
              <CardContent className="flex flex-wrap items-center gap-x-8 gap-y-5 p-5">
                <div className="flex items-center gap-4">
                  <MiniRing value={project.progress ?? 0} />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Overall progress
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {doneTasks}/{tasks.length} tasks · {doneMs}/{milestones.length} milestones
                      complete
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                  <HeroFact
                    icon={<ListChecks className="h-4 w-4" />}
                    label="Tasks done"
                    value={`${doneTasks} / ${tasks.length}`}
                  />
                  <HeroFact
                    icon={<Flag className="h-4 w-4" />}
                    label="Milestones"
                    value={`${doneMs} / ${milestones.length}`}
                  />
                  <HeroFact
                    icon={<Clock className="h-4 w-4" />}
                    label="Hours logged"
                    value={`${hours.toFixed(1)}${project.plannedHours ? ` / ${project.plannedHours}` : ""}`}
                    sub={`${billable.toFixed(1)} billable`}
                  />
                </div>
                {(project.repoUrl || project.stagingUrl || project.productionUrl) && (
                  <div className="flex flex-wrap gap-2 sm:ml-auto">
                    {(
                      [
                        ["Repository", project.repoUrl],
                        ["Staging", project.stagingUrl],
                        ["Live", project.productionUrl],
                      ] as const
                    )
                      .filter(([, u]) => u)
                      .map(([l, u]) => (
                        <Button
                          key={l}
                          asChild
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                        >
                          <a href={u as string} target="_blank" rel="noreferrer">
                            <ExternalLink className="mr-1 h-3 w-3" />
                            {l}
                          </a>
                        </Button>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-3">
              <SectionLabel>Financials</SectionLabel>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat
                  label="Invoiced"
                  value={money(fin.invoiced)}
                  sub={`${money(fin.paid)} received`}
                  icon={<Receipt className="h-4 w-4" />}
                />
                <Stat
                  label="Expenses"
                  value={money(fin.expenses)}
                  icon={<Wallet className="h-4 w-4" />}
                />
                <Stat
                  label="Labour (est.)"
                  value={money(fin.labour)}
                  sub={`${hours.toFixed(1)} h × ${money(HOURLY_COST)}/h`}
                  icon={<Clock className="h-4 w-4" />}
                />
                <Stat
                  label="Profit to date"
                  value={money(fin.invoiced - fin.expenses - fin.labour)}
                  tone={fin.invoiced - fin.expenses - fin.labour >= 0 ? "positive" : "negative"}
                  sub={
                    project.budget
                      ? `${Math.round(((fin.expenses + fin.labour) / project.budget) * 100)}% of cost budget used`
                      : undefined
                  }
                  icon={<TrendingUp className="h-4 w-4" />}
                />
              </div>
            </div>

            <div className="space-y-3">
              <SectionLabel>Commercials</SectionLabel>
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat
                  label="Contract value"
                  value={money(project.contractValue)}
                  icon={<Gauge className="h-4 w-4" />}
                />
                <Stat
                  label="Cost budget"
                  value={money(project.budget)}
                  icon={<Target className="h-4 w-4" />}
                />
                <Stat
                  label="Target date"
                  value={shortDate(project.dueDate)}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">Phases & tasks</CardTitle>
                  {phases.length === 0 && (
                    <Button size="sm" variant="outline" onClick={applyTemplate}>
                      <Wand2 className="mr-1 h-3.5 w-3.5" /> Use standard{" "}
                      {humanize(project.projectType)} phases
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {[...phases, { id: "", name: "Unphased" }].map((ph: any) => {
                    const list = tasks.filter((t: any) => (t.phaseId ?? "") === ph.id);
                    if (!ph.id && list.length === 0) return null;
                    const phaseDone = list.filter((t: any) => t.status === "done").length;
                    const phasePct = list.length ? (phaseDone / list.length) * 100 : 0;
                    return (
                      <div key={ph.id || "none"} className="overflow-hidden rounded-lg border">
                        <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-semibold">{ph.name}</span>
                            <span className="shrink-0 rounded-full bg-muted px-1.5 text-[11px] font-medium text-muted-foreground">
                              {phaseDone}/{list.length}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {ph.id && (
                              <>
                                <Select
                                  value={ph.status}
                                  onValueChange={(v) =>
                                    run.mutate(() =>
                                      updateRecord("project-phases", ph.id, { status: v }),
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-7 w-32 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {["todo", "in_progress", "blocked", "review", "done"].map(
                                      (s) => (
                                        <SelectItem key={s} value={s}>
                                          {humanize(s)}
                                        </SelectItem>
                                      ),
                                    )}
                                  </SelectContent>
                                </Select>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-destructive"
                                  onClick={() =>
                                    run.mutate(() => deleteRecord("project-phases", ph.id))
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                        {list.length > 0 && (
                          <Progress value={phasePct} className="h-1 rounded-none" />
                        )}
                        <ul className="divide-y">
                          {list.map((t: any) => (
                            <li key={t.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                              <Checkbox
                                checked={t.status === "done"}
                                onCheckedChange={(c) =>
                                  run.mutate(() =>
                                    updateRecord("tasks", t.id, { status: c ? "done" : "todo" }),
                                  )
                                }
                              />
                              <span
                                className={`flex-1 ${t.status === "done" ? "text-muted-foreground line-through" : ""}`}
                              >
                                {t.title}
                              </span>
                              <StatusBadge value={t.priority} />
                              <span className="w-20 text-right text-xs text-muted-foreground">
                                {shortDate(t.dueDate)}
                              </span>
                            </li>
                          ))}
                          {list.length === 0 && (
                            <li className="px-3 py-2 text-xs text-muted-foreground">
                              No tasks yet.
                            </li>
                          )}
                        </ul>
                      </div>
                    );
                  })}

                  <form
                    className="flex flex-wrap gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!task.title.trim()) return;
                      run.mutate(() =>
                        createRecord("tasks", {
                          projectId: id,
                          title: task.title,
                          phaseId: task.phaseId || null,
                          status: "todo",
                          priority: "medium",
                          position: tasks.length,
                        }),
                      );
                      setTask({ title: "", phaseId: task.phaseId });
                    }}
                  >
                    <Input
                      className="min-w-48 flex-1"
                      placeholder="New task…"
                      value={task.title}
                      onChange={(e) => setTask({ ...task, title: e.target.value })}
                    />
                    <Select
                      value={task.phaseId || "none"}
                      onValueChange={(v) => setTask({ ...task, phaseId: v === "none" ? "" : v })}
                    >
                      <SelectTrigger className="w-44">
                        <SelectValue placeholder="Phase" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No phase</SelectItem>
                        {phases.map((p: any) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="submit">
                      <Plus className="mr-1 h-4 w-4" />
                      Task
                    </Button>
                  </form>

                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!phaseName.trim()) return;
                      run.mutate(() =>
                        createRecord("project-phases", {
                          projectId: id,
                          name: phaseName,
                          position: phases.length,
                        }),
                      );
                      setPhaseName("");
                    }}
                  >
                    <Input
                      placeholder="Add a phase or sprint…"
                      value={phaseName}
                      onChange={(e) => setPhaseName(e.target.value)}
                    />
                    <Button type="submit" variant="outline">
                      <Plus className="mr-1 h-4 w-4" />
                      Phase
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Flag className="h-4 w-4 text-primary" />
                    Milestones
                  </CardTitle>
                  {milestones.length > 0 && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {doneMs}/{milestones.length} done
                    </span>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  {milestones.map((m: any) => {
                    const late = !m.completed && m.dueDate && new Date(m.dueDate) < new Date();
                    return (
                      <div
                        key={m.id}
                        className="group flex items-start gap-3 rounded-lg border p-2.5 transition hover:bg-muted/30"
                      >
                        <Checkbox
                          className="mt-0.5"
                          checked={m.completed}
                          onCheckedChange={(c) =>
                            run.mutate(() =>
                              updateRecord("project-milestones", m.id, { completed: !!c }),
                            )
                          }
                        />
                        <div className="flex-1">
                          <p
                            className={`text-sm font-medium ${m.completed ? "text-muted-foreground line-through" : ""}`}
                          >
                            {m.title}
                          </p>
                          <p
                            className={`text-xs ${late ? "font-semibold text-destructive" : "text-muted-foreground"}`}
                          >
                            {late ? "Overdue · " : ""}
                            {shortDate(m.dueDate)}
                            {m.billingAmount ? ` · bill ${money(m.billingAmount)}` : ""}
                          </p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-destructive opacity-0 transition group-hover:opacity-100"
                          onClick={() => run.mutate(() => deleteRecord("project-milestones", m.id))}
                          aria-label={`Delete ${m.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    );
                  })}
                  {milestones.length === 0 && (
                    <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                      No milestones yet — add one below to track key deliverables and billing
                      points.
                    </p>
                  )}
                  <form
                    className="space-y-2 border-t pt-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!ms.title.trim()) return;
                      run.mutate(() =>
                        createRecord("project-milestones", {
                          projectId: id,
                          title: ms.title,
                          dueDate: ms.dueDate || null,
                          billingAmount: ms.billingAmount ? Number(ms.billingAmount) : null,
                        }),
                      );
                      setMs({ title: "", dueDate: "", billingAmount: "" });
                    }}
                  >
                    <Input
                      placeholder="Milestone title"
                      value={ms.title}
                      onChange={(e) => setMs({ ...ms, title: e.target.value })}
                    />
                    <div className="flex gap-2">
                      <Input
                        type="date"
                        value={ms.dueDate}
                        onChange={(e) => setMs({ ...ms, dueDate: e.target.value })}
                      />
                      <Input
                        type="number"
                        placeholder="Bill amount"
                        value={ms.billingAmount}
                        onChange={(e) => setMs({ ...ms, billingAmount: e.target.value })}
                      />
                    </div>
                    <Button type="submit" size="sm" className="w-full">
                      <Plus className="mr-1 h-4 w-4" />
                      Add milestone
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </h3>
  );
}

function HeroFact({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-muted-foreground/70">{icon}</span>
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="text-base font-bold tracking-tight">{value}</p>
        {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  extra,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  extra?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "positive" | "negative";
}) {
  const valueCls =
    tone === "positive"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "negative"
        ? "text-destructive"
        : "";
  return (
    <div className="rounded-xl border border-border bg-card p-4 transition hover:border-foreground/15">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        {icon && <span className="shrink-0 text-muted-foreground/70">{icon}</span>}
      </div>
      <p className={`mt-1.5 text-2xl font-bold tracking-tight ${valueCls}`}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      {extra}
    </div>
  );
}

/** Compact circular progress indicator for the overview hero. */
function MiniRing({ value, size = 72 }: { value: number; size?: number }) {
  const stroke = 6;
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
          stroke="hsl(var(--primary))"
          strokeDasharray={circ}
          strokeDashoffset={circ - (circ * pct) / 100}
        />
      </svg>
      <span className="absolute text-sm font-bold tabular-nums">{Math.round(pct)}%</span>
    </div>
  );
}
