import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Loader2, Trash2, Copy, Check, LifeBuoy } from "lucide-react";
import { useHolidays, useAddHoliday, useRemoveHoliday } from "@/features/holidays";
import { authApi, GoogleSignInButton, useSession, useSignOut } from "@/features/auth";
import {
  useNotificationPrefs,
  useSetNotificationPrefs,
  useUpdateMe,
  useUsers,
} from "@/features/users";
import { useOrganization, useUpdateOrganization, type Organization } from "@/features/organization";
import { ApiError, apiClient } from "@/lib/api-client";

export const Route = createFileRoute("/_authenticated/app/settings")({
  head: () => ({ meta: [{ title: "Settings — Tekrem" }] }),
  component: SettingsPage,
});

const errMsg = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback;

function SettingsPage() {
  const { user } = useSession();
  const roles = user?.roles ?? [];
  const isAdmin = roles.includes("super_admin") || roles.includes("managing_director");
  const usersQuery = useUsers({ take: 1000 });
  const me = usersQuery.data?.data.find((u) => u.id === user?.id);
  const updateMe = useUpdateMe();

  const [fullName, setFullName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (me) {
      setFullName(me.fullName ?? "");
      setJobTitle(me.jobTitle ?? "");
      setPhone(me.phone ?? "");
    }
  }, [me]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    updateMe.mutate(
      { fullName: fullName.trim(), jobTitle: jobTitle.trim(), phone: phone.trim() },
      {
        onSuccess: () => toast.success("Profile updated"),
        onError: (error) => toast.error(errMsg(error, "Could not update profile")),
      },
    );
  };

  if (usersQuery.isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, account and organization.
        </p>
      </div>

      <Tabs defaultValue="account">
        <TabsList className="h-auto max-w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="organization">Organization</TabsTrigger>
          {isAdmin && <TabsTrigger value="integrations">Integrations</TabsTrigger>}
        </TabsList>

        {/* Account: profile, roles, security, notifications */}
        <TabsContent value="account" className="space-y-6 pt-4">
          {/* Profile */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Profile</CardTitle>
              <CardDescription>Displayed across the ERP and to your teammates.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={save} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="full">Full name</Label>
                    <Input
                      id="full"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      maxLength={100}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={user?.email ?? ""} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="job">Job title</Label>
                    <Input
                      id="job"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      maxLength={80}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={30}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={updateMe.isPending}>
                  {updateMe.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save changes
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Roles */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Roles &amp; permissions</CardTitle>
              <CardDescription>Roles are assigned by a super administrator.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {roles.length === 0 ? (
                  <Badge variant="outline">No roles assigned</Badge>
                ) : (
                  roles.map((r) => (
                    <Badge key={r} className="capitalize">
                      {r.replace(/_/g, " ")}
                    </Badge>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Security */}
          <SecuritySettings />

          {/* Notifications */}
          <NotificationsSettings />
        </TabsContent>

        {/* Organization: company profile, document numbering, public holidays */}
        <TabsContent value="organization" className="space-y-6 pt-4">
          {/* Organization (real, admin-editable) */}
          <OrganizationSettings canEdit={isAdmin} />

          {/* Document numbering (admin only) */}
          {isAdmin && <DocumentNumberingSettings />}

          {/* Public holidays */}
          <HolidaysSettings canEdit={isAdmin} />
        </TabsContent>

        {/* Integrations: providers + embeddable widget (admin only) */}
        {isAdmin && (
          <TabsContent value="integrations" className="space-y-6 pt-4">
            {/* Integrations (admin only) */}
            <IntegrationsSettings />

            {/* Embeddable support widget (admin only) */}
            <SupportWidgetSettings />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function SupportWidgetSettings() {
  const [source, setSource] = useState("");
  const [color, setColor] = useState("#6d28d9");
  const [title, setTitle] = useState("Get support");
  const [category, setCategory] = useState("");
  const [position, setPosition] = useState<"right" | "left">("right");
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://tekreminnovations.com";

  const attrs = [
    `src="${origin}/embed/support.js"`,
    source && `data-source="${source}"`,
    `data-color="${color}"`,
    title !== "Get support" && `data-title="${title}"`,
    category && `data-category="${category}"`,
    position === "left" && `data-position="left"`,
    "async",
  ].filter(Boolean);
  const snippet = `<script ${attrs.join("\n        ")}></script>`;

  const previewQs = new URLSearchParams();
  if (source) previewQs.set("source", source);
  if (color) previewQs.set("color", color);
  if (title) previewQs.set("title", title);
  if (category) previewQs.set("category", category);
  const previewSrc = `${origin}/embed/support${previewQs.toString() ? `?${previewQs}` : ""}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      toast.success("Embed snippet copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy — select and copy manually");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display">
          <LifeBuoy className="h-5 w-5" /> Support widget
        </CardTitle>
        <CardDescription>
          Drop a floating support widget into any Tekrem system. It submits and tracks tickets here
          — no setup on the other site.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="w-source">System name (source)</Label>
            <Input
              id="w-source"
              placeholder="e.g. mako"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Tags each ticket with where it came from.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="w-title">Panel title</Label>
            <Input id="w-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="w-category">Default category (optional)</Label>
            <Input
              id="w-category"
              placeholder="e.g. billing"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="w-color">Accent colour</Label>
            <div className="flex items-center gap-2">
              <input
                id="w-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-10 w-12 cursor-pointer rounded-md border border-border bg-transparent"
              />
              <Input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Launcher position</Label>
            <div className="flex gap-2">
              {(["right", "left"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPosition(p)}
                  className={`rounded-full border px-4 py-1.5 text-sm capitalize transition-colors ${
                    position === p
                      ? "border-transparent bg-brand-gradient text-primary-foreground"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  Bottom {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Embed snippet</Label>
            <Button size="sm" variant="outline" onClick={copy}>
              {copied ? (
                <Check className="mr-1 h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="mr-1 h-4 w-4" />
              )}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-border bg-muted/50 p-4 text-xs leading-relaxed">
            <code>{snippet}</code>
          </pre>
          <p className="text-xs text-muted-foreground">
            Paste before <code className="rounded bg-muted px-1">&lt;/body&gt;</code> on any page of
            the other system. You can also link straight to{" "}
            <a
              href={previewSrc}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              the standalone support page
            </a>
            .
          </p>
        </div>

        <div className="space-y-2">
          <Label>Live preview</Label>
          <div className="overflow-hidden rounded-xl border border-border">
            <iframe
              key={previewSrc}
              src={previewSrc}
              title="Support widget preview"
              className="h-[560px] w-full bg-background"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

type IntegrationGroup = "sms" | "email" | "ai" | "google" | "payments" | "github";

interface SettingStatus {
  key: string;
  group: IntegrationGroup;
  label: string;
  secret: boolean;
  kind: string;
  placeholder?: string;
  options?: string[];
  value: string | null;
  set: boolean;
  source: "db" | "env" | "none";
}

const INTEGRATION_GROUPS: { group: IntegrationGroup; title: string; description: string }[] = [
  { group: "sms", title: "SMS (Trinolux)", description: "Gateway for OTP, alerts and bulk send." },
  { group: "email", title: "Email (Resend / SMTP)", description: "Transactional email delivery." },
  {
    group: "ai",
    title: "AI drafting & documentation",
    description:
      "Powers support-ticket drafting and AI-assisted project documentation. Works with Anthropic or any OpenAI-compatible provider (OpenAI, DeepSeek, Gemini, Groq, Mistral, xAI).",
  },
  { group: "google", title: "Google sign-in", description: "OAuth client for Google login." },
  {
    group: "payments",
    title: "Mobile money (Relay)",
    description: "Collect invoice payments via MTN, Airtel & Zamtel.",
  },
  {
    group: "github",
    title: "GitHub",
    description: "Token for repository access and AI-assisted documentation.",
  },
];

const SOURCE_LABEL: Record<SettingStatus["source"], string> = {
  db: "Saved in app",
  env: "From environment",
  none: "Not set",
};

// Sensible default model per AI provider (mirrors the API's DEFAULT_MODELS). Selecting a
// provider fills the model field with its default — unless the admin typed a custom one.
const PROVIDER_MODELS: Record<string, string> = {
  anthropic: "claude-opus-5-5",
  openai: "gpt-4o",
  deepseek: "deepseek-chat",
  gemini: "gemini-2.0-flash",
  groq: "llama-3.3-70b-versatile",
  mistral: "mistral-large-latest",
  xai: "grok-2-latest",
};
const DEFAULT_MODEL_VALUES = new Set(Object.values(PROVIDER_MODELS));

function IntegrationsSettings() {
  const queryClient = useQueryClient();
  const q = useQuery({
    queryKey: ["integrations"],
    queryFn: () => apiClient.get<SettingStatus[]>("/integrations"),
  });
  const settings = q.data;

  // Draft values keyed by setting key. Non-secrets seed from the effective value;
  // secrets stay blank (blank = keep the stored value on save).
  const [draft, setDraft] = useState<Record<string, string>>({});
  // Secret keys the admin chose to clear (sends null → reverts to env fallback).
  const [cleared, setCleared] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!settings) return;
    const next: Record<string, string> = {};
    for (const s of settings) next[s.key] = s.secret ? "" : (s.value ?? "");
    setDraft(next);
    setCleared({});
  }, [settings]);

  const mutation = useMutation({
    mutationFn: (patch: Record<string, string | null>) =>
      apiClient.patch<SettingStatus[]>("/integrations", { settings: patch }),
    onSuccess: (data) => {
      queryClient.setQueryData(["integrations"], data);
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      toast.success("Integration settings saved");
    },
    onError: (error) => toast.error(errMsg(error, "Could not save integration settings")),
  });

  const onSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const patch: Record<string, string | null> = {};
    for (const s of settings) {
      if (s.secret) {
        if (cleared[s.key]) patch[s.key] = null;
        else if ((draft[s.key] ?? "") !== "") patch[s.key] = draft[s.key];
      } else {
        const next = draft[s.key] ?? "";
        const current = s.value ?? "";
        if (next !== current) patch[s.key] = next;
      }
    }
    if (Object.keys(patch).length === 0) {
      toast.info("No changes to save");
      return;
    }
    mutation.mutate(patch);
  };

  const Field = ({ s }: { s: SettingStatus }) => {
    const isCleared = !!cleared[s.key];
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs">{s.label}</Label>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {isCleared ? "Will clear" : s.set ? SOURCE_LABEL[s.source] : "Not set"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {s.kind === "select" && s.options ? (
            <Select
              value={draft[s.key] ?? ""}
              disabled={isCleared}
              onValueChange={(v) =>
                setDraft((d) => {
                  const next = { ...d, [s.key]: v };
                  // Picking an AI provider fills in its default model, unless a custom one is set.
                  if (s.key === "ai.provider") {
                    const current = d["ai.model"] ?? "";
                    if (!current || DEFAULT_MODEL_VALUES.has(current)) {
                      next["ai.model"] = PROVIDER_MODELS[v] ?? current;
                    }
                  }
                  return next;
                })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={s.placeholder ?? "Select…"} />
              </SelectTrigger>
              <SelectContent>
                {s.options.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              type={s.secret ? "password" : s.kind === "number" ? "number" : "text"}
              value={draft[s.key] ?? ""}
              disabled={isCleared}
              placeholder={
                s.secret
                  ? s.set
                    ? "•••••••• (leave blank to keep)"
                    : (s.placeholder ?? "Not set")
                  : s.key === "ai.model"
                    ? `e.g. ${PROVIDER_MODELS[draft["ai.provider"] || "anthropic"] ?? "claude-opus-5-5"}`
                    : s.placeholder
              }
              autoComplete={s.secret ? "new-password" : "off"}
              onChange={(e) => setDraft((d) => ({ ...d, [s.key]: e.target.value }))}
            />
          )}
          {s.secret && s.set && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0 text-xs"
              onClick={() => {
                setCleared((c) => ({ ...c, [s.key]: !c[s.key] }));
                setDraft((d) => ({ ...d, [s.key]: "" }));
              }}
            >
              {isCleared ? "Undo" : "Clear"}
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Integrations</CardTitle>
        <CardDescription>
          Configure providers in-app. Values saved here override environment defaults; secrets are
          stored encrypted and never shown again.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {q.isLoading || !settings ? (
          <p className="py-2 text-sm text-muted-foreground">Loading…</p>
        ) : (
          <form onSubmit={onSave} className="space-y-6">
            {INTEGRATION_GROUPS.map(({ group, title, description }) => {
              const fields = settings.filter((s) => s.group === group);
              if (fields.length === 0) return null;
              return (
                <div key={group} className="space-y-3">
                  <div>
                    <p className="text-sm font-medium">{title}</p>
                    <p className="text-xs text-muted-foreground">{description}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {fields.map((s) => (
                      <Field key={s.key} s={s} />
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="flex justify-end">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save changes
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function HolidaysSettings({ canEdit }: { canEdit: boolean }) {
  const holidaysQuery = useHolidays();
  const add = useAddHoliday();
  const remove = useRemoveHoliday();
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const rows = holidaysQuery.data ?? [];

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !name.trim()) return toast.error("Pick a date and enter a name");
    add.mutate(
      { date, name: name.trim() },
      {
        onSuccess: () => {
          toast.success("Holiday added");
          setDate("");
          setName("");
        },
        onError: (error) =>
          toast.error(errMsg(error, "Could not add — that date may already exist")),
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Public holidays</CardTitle>
        <CardDescription>Excluded from leave-day counting for everyone.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {canEdit && (
          <form onSubmit={onAdd} className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-44"
              />
            </div>
            <div className="min-w-48 flex-1 space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Independence Day"
              />
            </div>
            <Button type="submit" disabled={add.isPending}>
              Add
            </Button>
          </form>
        )}
        {holidaysQuery.isLoading ? (
          <p className="py-2 text-sm text-muted-foreground">Loading…</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {rows.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-sm">
                  <span className="font-mono text-xs text-muted-foreground">
                    {new Date(`${h.date}T12:00:00`).toLocaleDateString(undefined, {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>{" "}
                  {h.name}
                </span>
                {canEdit && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive"
                    aria-label="Remove holiday"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(h.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </li>
            ))}
            {rows.length === 0 && (
              <li className="py-2.5 text-sm text-muted-foreground">No holidays yet.</li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

interface DocSeq {
  type: string;
  prefix: string;
  padding: number;
  nextNumber: number;
  resetYearly: boolean;
  year: number;
}

const DOC_LABELS: Record<string, string> = {
  quote: "Quotations",
  invoice: "Invoices",
  purchase_order: "Purchase orders",
  production_job: "Production jobs",
  ticket: "Support tickets",
  project: "Projects",
};

function DocumentNumberingSettings() {
  const qc = useQueryClient();
  const seqQuery = useQuery({
    queryKey: ["document-sequences"],
    queryFn: () => apiClient.get<DocSeq[]>("/document-sequences"),
  });
  const [edits, setEdits] = useState<Record<string, Partial<DocSeq>>>({});
  const save = useMutation({
    mutationFn: ({ type, body }: { type: string; body: Partial<DocSeq> }) =>
      apiClient.patch<DocSeq>(`/document-sequences/${type}`, body),
    onSuccess: () => {
      toast.success("Numbering updated");
      setEdits({});
      qc.invalidateQueries({ queryKey: ["document-sequences"] });
    },
    onError: (error) => toast.error(errMsg(error, "Could not save numbering")),
  });

  const rows = seqQuery.data ?? [];
  const field = <K extends keyof DocSeq>(s: DocSeq, k: K): DocSeq[K] =>
    (edits[s.type]?.[k] ?? s[k]) as DocSeq[K];
  const set = (type: string, patch: Partial<DocSeq>) =>
    setEdits((e) => ({ ...e, [type]: { ...e[type], ...patch } }));
  const preview = (s: DocSeq) => {
    const prefix = String(field(s, "prefix"));
    const padding = Number(field(s, "padding")) || 1;
    const num = String(s.nextNumber).padStart(padding, "0");
    return field(s, "resetYearly") ? `${prefix}-${s.year}-${num}` : `${prefix}-${num}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Document numbering</CardTitle>
        <CardDescription>
          Reference numbers are assigned automatically when a record is created.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {seqQuery.isLoading ? (
          <p className="py-3 text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="space-y-5">
            {rows.map((s) => (
              <div key={s.type} className="rounded-xl border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{DOC_LABELS[s.type] ?? s.type}</p>
                  <code className="rounded bg-muted px-2 py-1 font-mono text-xs">{preview(s)}</code>
                </div>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Prefix</Label>
                    <Input
                      className="w-28"
                      value={String(field(s, "prefix"))}
                      onChange={(e) => set(s.type, { prefix: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Digits</Label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      className="w-20"
                      value={String(field(s, "padding"))}
                      onChange={(e) => set(s.type, { padding: Number(e.target.value) })}
                    />
                  </div>
                  <div className="flex items-center gap-2 pb-2.5">
                    <Switch
                      checked={Boolean(field(s, "resetYearly"))}
                      onCheckedChange={(v) => set(s.type, { resetYearly: v })}
                    />
                    <span className="text-sm">Reset yearly</span>
                  </div>
                  <Button
                    size="sm"
                    className="ml-auto"
                    disabled={!edits[s.type] || save.isPending}
                    onClick={() => save.mutate({ type: s.type, body: edits[s.type] })}
                  >
                    Save
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const NOTIF_CATEGORIES: { key: string; label: string; description: string }[] = [
  { key: "project", label: "Projects", description: "Project updates and milestones" },
  { key: "task", label: "Tasks", description: "Assignments and status changes" },
  { key: "approval", label: "Approvals", description: "Items awaiting your decision" },
  { key: "finance", label: "Finance", description: "Invoices and payments" },
  { key: "hr", label: "HR & leave", description: "Timesheets, leave and payroll" },
  { key: "inventory", label: "Inventory", description: "Low stock and stock movements" },
  { key: "procurement", label: "Procurement", description: "Purchase orders" },
  { key: "production", label: "Production", description: "Jobs and print runs" },
  { key: "support", label: "Support", description: "Tickets and SLAs" },
  { key: "general", label: "General", description: "Everything else" },
];

function NotificationsSettings() {
  const prefsQuery = useNotificationPrefs();
  const setPrefs = useSetNotificationPrefs();
  const prefs = prefsQuery.data?.preferences ?? {};
  const enabled = (key: string) => prefs[key] !== false;

  const toggle = (key: string, on: boolean) => {
    setPrefs.mutate(
      { ...prefs, [key]: on },
      {
        onError: (error) => toast.error(errMsg(error, "Could not update preference")),
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Notifications</CardTitle>
        <CardDescription>Choose which in-app notifications reach you.</CardDescription>
      </CardHeader>
      <CardContent>
        {prefsQuery.isLoading ? (
          <p className="py-3 text-sm text-muted-foreground">Loading preferences…</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {NOTIF_CATEGORIES.map((c) => (
              <li key={c.key} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{c.label}</p>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                </div>
                <Switch
                  checked={enabled(c.key)}
                  disabled={setPrefs.isPending}
                  onCheckedChange={(v) => toggle(c.key, v)}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function SecuritySettings() {
  const navigate = useNavigate();
  const signOut = useSignOut();
  const qc = useQueryClient();
  const meQuery = useQuery({ queryKey: ["me"], queryFn: authApi.me });
  const linkGoogle = useMutation({
    mutationFn: (idToken: string) => authApi.linkGoogle(idToken),
    onSuccess: () => {
      toast.success("Google linked");
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error) => toast.error(errMsg(error, "Could not link Google")),
  });
  const unlinkGoogle = useMutation({
    mutationFn: () => authApi.unlinkGoogle(),
    onSuccess: () => {
      toast.success("Google unlinked");
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error) => toast.error(errMsg(error, "Could not unlink Google")),
  });
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const change = useMutation({
    mutationFn: () =>
      authApi.changePassword({ currentPassword: cur || undefined, newPassword: next }),
    onSuccess: () => {
      toast.success("Password changed");
      setCur("");
      setNext("");
      setConfirm("");
    },
    onError: (error) => toast.error(errMsg(error, "Could not change password")),
  });

  const sessions = useQuery({ queryKey: ["auth-sessions"], queryFn: authApi.listSessions });

  const revokeAll = useMutation({
    mutationFn: () => authApi.revokeAllSessions(),
    onSuccess: async () => {
      toast.success("Signed out of all devices");
      await signOut.mutateAsync().catch(() => {});
      navigate({ to: "/auth", replace: true });
    },
    onError: (error) => toast.error(errMsg(error, "Could not sign out everywhere")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return toast.error("New password must be at least 8 characters");
    if (next !== confirm) return toast.error("New passwords do not match");
    change.mutate();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Security</CardTitle>
        <CardDescription>Password and the devices signed in to your account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="cur">Current password</Label>
              <Input
                id="cur"
                type="password"
                autoComplete="current-password"
                value={cur}
                onChange={(e) => setCur(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="np">New password</Label>
              <Input
                id="np"
                type="password"
                autoComplete="new-password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cp">Confirm new password</Label>
              <Input
                id="cp"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" disabled={change.isPending}>
            {change.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Change password
          </Button>
        </form>

        <div className="space-y-3 border-t pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">Signed-in devices</p>
              <p className="text-sm text-muted-foreground">
                Sessions currently able to access your account.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => revokeAll.mutate()}
              disabled={revokeAll.isPending}
            >
              {revokeAll.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign out everywhere
            </Button>
          </div>
          {sessions.isLoading ? (
            <p className="py-3 text-sm text-muted-foreground">Loading sessions…</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {(sessions.data ?? []).map((s) => (
                <li key={s.id} className="py-3">
                  <p className="truncate text-sm font-medium">{s.userAgent ?? "Unknown device"}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.ip ?? "unknown IP"} · last active {new Date(s.lastUsedAt).toLocaleString()}
                  </p>
                </li>
              ))}
              {sessions.data?.length === 0 && (
                <li className="py-3 text-sm text-muted-foreground">No active sessions.</li>
              )}
            </ul>
          )}
        </div>

        <div className="space-y-3 border-t pt-6">
          <p className="font-medium">Google sign-in</p>
          {meQuery.data?.googleLinked ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Your account is linked to Google.</p>
              <Button
                variant="outline"
                size="sm"
                disabled={unlinkGoogle.isPending}
                onClick={() => unlinkGoogle.mutate()}
              >
                Unlink Google
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Link your Google account to sign in with one tap.
              </p>
              <GoogleSignInButton
                onCredential={(idToken) => linkGoogle.mutate(idToken)}
                disabled={linkGoogle.isPending}
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function OrganizationSettings({ canEdit }: { canEdit: boolean }) {
  const orgQuery = useOrganization();
  const update = useUpdateOrganization();
  const org = orgQuery.data;
  const [form, setForm] = useState<Record<string, any>>({});

  useEffect(() => {
    if (org) setForm({ ...org });
  }, [org]);

  if (orgQuery.isLoading) {
    return (
      <Card>
        <CardContent className="grid place-items-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }
  if (!org) return null;

  const set = (k: keyof Organization, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const field = (k: keyof Organization) => (form[k] ?? "") as string;

  const onSave = (e: React.FormEvent) => {
    e.preventDefault();
    update.mutate(
      {
        name: String(form.name ?? "").trim(),
        tradingName: form.tradingName?.trim() || undefined,
        email: form.email?.trim() || undefined,
        phone: form.phone?.trim() || undefined,
        website: form.website?.trim() || undefined,
        addressLine: form.addressLine?.trim() || undefined,
        city: form.city?.trim() || undefined,
        country: form.country?.trim() || undefined,
        tpin: form.tpin?.trim() || undefined,
        vatNumber: form.vatNumber?.trim() || undefined,
        currency: form.currency?.trim() || undefined,
        vatRate: form.vatRate === "" || form.vatRate == null ? undefined : Number(form.vatRate),
        pricesIncludeVat: !!form.pricesIncludeVat,
        paymentTermsDays: Number(form.paymentTermsDays) || 0,
        quoteValidityDays: Number(form.quoteValidityDays) || 0,
        invoiceFooter: form.invoiceFooter?.trim() || undefined,
      },
      {
        onSuccess: () => toast.success("Organization updated"),
        onError: (error) => toast.error(errMsg(error, "Could not save organization")),
      },
    );
  };

  if (!canEdit) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-display">Organization</CardTitle>
          <CardDescription>Company details, set by an administrator.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <Detail label="Organization" value={org.name} />
          <Detail label="Currency" value={org.currency} />
          <Detail label="VAT" value={`${Number(org.vatRate)}%`} />
          {org.tpin && <Detail label="TPIN" value={org.tpin} />}
          {org.email && <Detail label="Email" value={org.email} />}
          {org.phone && <Detail label="Phone" value={org.phone} />}
        </CardContent>
      </Card>
    );
  }

  const lbl = "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Organization</CardTitle>
        <CardDescription>
          Company profile and finance defaults used across invoices, quotes and payslips.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSave} className="space-y-6">
          <section className="space-y-4">
            <p className={lbl}>Company</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Row label="Legal name" required>
                <Input
                  value={field("name")}
                  onChange={(e) => set("name", e.target.value)}
                  maxLength={200}
                  required
                />
              </Row>
              <Row label="Trading name">
                <Input
                  value={field("tradingName")}
                  onChange={(e) => set("tradingName", e.target.value)}
                  maxLength={200}
                />
              </Row>
              <Row label="Email">
                <Input
                  type="email"
                  value={field("email")}
                  onChange={(e) => set("email", e.target.value)}
                />
              </Row>
              <Row label="Phone">
                <Input value={field("phone")} onChange={(e) => set("phone", e.target.value)} />
              </Row>
              <Row label="Website">
                <Input value={field("website")} onChange={(e) => set("website", e.target.value)} />
              </Row>
            </div>
          </section>

          <section className="space-y-4 border-t pt-6">
            <p className={lbl}>Registration &amp; address</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Row label="TPIN">
                <Input value={field("tpin")} onChange={(e) => set("tpin", e.target.value)} />
              </Row>
              <Row label="VAT number">
                <Input
                  value={field("vatNumber")}
                  onChange={(e) => set("vatNumber", e.target.value)}
                />
              </Row>
              <Row label="Address" full>
                <Input
                  value={field("addressLine")}
                  onChange={(e) => set("addressLine", e.target.value)}
                />
              </Row>
              <Row label="City">
                <Input value={field("city")} onChange={(e) => set("city", e.target.value)} />
              </Row>
              <Row label="Country">
                <Input value={field("country")} onChange={(e) => set("country", e.target.value)} />
              </Row>
            </div>
          </section>

          <section className="space-y-4 border-t pt-6">
            <p className={lbl}>Finance defaults</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <Row label="Currency">
                <Input
                  value={field("currency")}
                  onChange={(e) => set("currency", e.target.value)}
                  maxLength={8}
                />
              </Row>
              <Row label="VAT rate (%)">
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={field("vatRate")}
                  onChange={(e) => set("vatRate", e.target.value)}
                />
              </Row>
              <Row label="Prices include VAT">
                <div className="flex h-11 items-center">
                  <Switch
                    checked={!!form.pricesIncludeVat}
                    onCheckedChange={(v) => set("pricesIncludeVat", v)}
                  />
                </div>
              </Row>
              <Row label="Payment terms (days)">
                <Input
                  type="number"
                  min={0}
                  max={365}
                  value={field("paymentTermsDays")}
                  onChange={(e) => set("paymentTermsDays", e.target.value)}
                />
              </Row>
              <Row label="Quote validity (days)">
                <Input
                  type="number"
                  min={0}
                  max={365}
                  value={field("quoteValidityDays")}
                  onChange={(e) => set("quoteValidityDays", e.target.value)}
                />
              </Row>
            </div>
            <Row label="Invoice footer / terms" full>
              <Textarea
                rows={3}
                value={field("invoiceFooter")}
                onChange={(e) => set("invoiceFooter", e.target.value)}
              />
            </Row>
          </section>

          <Button type="submit" disabled={update.isPending}>
            {update.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save organization
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function Row({
  label,
  children,
  required,
  full,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  full?: boolean;
}) {
  return (
    <div className={`space-y-1.5 ${full ? "sm:col-span-full" : ""}`}>
      <Label className="text-sm">
        {label}
        {required && <span className="text-primary-glow"> *</span>}
      </Label>
      {children}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-medium">{value}</div>
    </div>
  );
}
