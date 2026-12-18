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
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Trash2,
  Copy,
  Check,
  LifeBuoy,
  type LucideIcon,
  MessageSquare,
  Mail,
  Sparkles,
  Globe,
  Smartphone,
  Github,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { useHolidays, useAddHoliday, useRemoveHoliday } from "@/features/holidays";
import {
  authApi,
  GoogleSignInButton,
  useSession,
  useSignOut,
  type CurrentUser,
} from "@/features/auth";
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

const GROUP_ICONS: Record<IntegrationGroup, LucideIcon> = {
  sms: MessageSquare,
  email: Mail,
  ai: Sparkles,
  google: Globe,
  payments: Smartphone,
  github: Github,
};

type GroupStatus = "ok" | "partial" | "none";

// A group is gauged on its credential (secret) fields when it has any, otherwise all fields.
const groupStatus = (fields: SettingStatus[]): GroupStatus => {
  const gauge = fields.some((f) => f.secret) ? fields.filter((f) => f.secret) : fields;
  const setN = gauge.filter((f) => f.set).length;
  if (setN === 0) return "none";
  return setN === gauge.length ? "ok" : "partial";
};

function StatusChip({ status }: { status: GroupStatus }) {
  const map: Record<GroupStatus, { label: string; cls: string; dot: string }> = {
    ok: {
      label: "Connected",
      cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      dot: "bg-emerald-500",
    },
    partial: {
      label: "Needs setup",
      cls: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      dot: "bg-amber-500",
    },
    none: {
      label: "Not configured",
      cls: "border-border bg-muted text-muted-foreground",
      dot: "bg-muted-foreground/50",
    },
  };
  const m = map[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${m.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

// Sensible default model per AI provider (mirrors the API's DEFAULT_MODELS). Selecting a
// provider fills the model field with its default — unless the admin typed a custom one.
const PROVIDER_MODELS: Record<string, string> = {
  anthropic: "claude-opus-5-5",
  openai: "gpt-4o",
  deepseek: "deepseek-chat",
  gemini: "gemini-2.0-flash",
  groq: "llama-3.3-70b-versatile",
  mistral: "mistral-small-latest",
  xai: "grok-2-latest",
};
const DEFAULT_MODEL_VALUES = new Set(Object.values(PROVIDER_MODELS));

// Curated model choices per provider for the Model dropdown. Not exhaustive — the Verify button
// fetches the live list the key can access and merges it in, and the current value is always kept.
const MODELS_BY_PROVIDER: Record<string, string[]> = {
  anthropic: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-4-8"],
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4.1", "o3-mini"],
  deepseek: ["deepseek-chat", "deepseek-reasoner"],
  gemini: ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-pro"],
  groq: [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
  ],
  mistral: ["mistral-small-latest", "mistral-large-latest", "open-mistral-nemo"],
  xai: ["grok-2-latest", "grok-2-mini"],
  openrouter: ["openrouter/auto"],
  together: ["meta-llama/Llama-3.3-70B-Instruct-Turbo"],
};

/** Unique, non-empty model options for a provider: curated list + discovered + the current value. */
function modelOptionsFor(provider: string, discovered: string[], current: string): string[] {
  return Array.from(
    new Set(
      [...(MODELS_BY_PROVIDER[provider] ?? []), ...discovered, current].filter(
        (m): m is string => !!m && m.trim() !== "",
      ),
    ),
  );
}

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
  // Secret keys the admin chose to reveal (show the typed value in plain text).
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  // Models discovered by the AI "Verify" button, merged into the Model dropdown.
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([]);

  useEffect(() => {
    if (!settings) return;
    const next: Record<string, string> = {};
    for (const s of settings) next[s.key] = s.secret ? "" : (s.value ?? "");
    setDraft(next);
    setCleared({});
    setRevealed({});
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

  // Everything the admin has changed but not yet saved (same rules as onSave).
  const buildPatch = (): Record<string, string | null> => {
    const patch: Record<string, string | null> = {};
    if (!settings) return patch;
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
    return patch;
  };
  const pendingKeys = Object.keys(buildPatch());
  const pendingCount = pendingKeys.length;

  const onSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const patch = buildPatch();
    if (Object.keys(patch).length === 0) {
      toast.info("No changes to save");
      return;
    }
    mutation.mutate(patch);
  };

  const onReset = () => {
    if (!settings) return;
    const next: Record<string, string> = {};
    for (const s of settings) next[s.key] = s.secret ? "" : (s.value ?? "");
    setDraft(next);
    setCleared({});
    setRevealed({});
  };

  // Rendered as a plain call (not <Field/>) so inputs keep focus across keystrokes.
  const renderField = (s: SettingStatus) => {
    const isCleared = !!cleared[s.key];
    const isRevealed = !!revealed[s.key];
    const isDirty = pendingKeys.includes(s.key);
    return (
      <div key={s.key} className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label className="flex items-center gap-1.5 text-xs font-medium">
            {s.label}
            {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-primary" title="Unsaved" />}
          </Label>
          <Badge
            variant="outline"
            className={`h-5 px-1.5 text-[10px] font-normal ${
              isCleared
                ? "border-amber-500/40 text-amber-600 dark:text-amber-400"
                : s.set
                  ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
            }`}
          >
            {isCleared ? "Will clear" : s.set ? SOURCE_LABEL[s.source] : "Not set"}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          {s.key === "ai.model" ? (
            (() => {
              const provider = draft["ai.provider"] || "anthropic";
              const current = draft[s.key] ?? "";
              const options = modelOptionsFor(provider, discoveredModels, current);
              return (
                <Select
                  value={current}
                  disabled={isCleared}
                  onValueChange={(v) => setDraft((d) => ({ ...d, [s.key]: v }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={`e.g. ${PROVIDER_MODELS[provider] ?? "claude-opus-5-5"}`}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {options.length === 0 ? (
                      <div className="px-2 py-1.5 text-xs text-muted-foreground">
                        No models — run Verify below.
                      </div>
                    ) : (
                      options.map((opt) => (
                        <SelectItem key={opt} value={opt}>
                          {opt}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              );
            })()
          ) : s.kind === "select" && s.options ? (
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
            <div className="relative flex-1">
              <Input
                type={
                  s.secret
                    ? isRevealed
                      ? "text"
                      : "password"
                    : s.kind === "number"
                      ? "number"
                      : "text"
                }
                value={draft[s.key] ?? ""}
                disabled={isCleared}
                className={s.secret ? "pr-9" : undefined}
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
              {s.secret && !isCleared && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setRevealed((r) => ({ ...r, [s.key]: !r[s.key] }))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                  aria-label={isRevealed ? "Hide value" : "Show value"}
                >
                  {isRevealed ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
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

  const presentGroups = INTEGRATION_GROUPS.map((g) => ({
    ...g,
    fields: settings?.filter((s) => s.group === g.group) ?? [],
  })).filter((g) => g.fields.length > 0);
  const connectedCount = presentGroups.filter((g) => groupStatus(g.fields) === "ok").length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle className="font-display">Integrations</CardTitle>
            <CardDescription>
              Configure providers in-app. Values saved here override environment defaults; secrets
              are stored encrypted and never shown again.
            </CardDescription>
          </div>
          {settings && presentGroups.length > 0 && (
            <Badge variant="secondary" className="shrink-0 font-normal">
              {connectedCount} of {presentGroups.length} connected
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {q.isLoading || !settings ? (
          <div className="space-y-3 py-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-lg border border-border bg-muted/40"
              />
            ))}
          </div>
        ) : (
          <form onSubmit={onSave} className="space-y-4">
            {presentGroups.map(({ group, title, description, fields }) => {
              const Icon = GROUP_ICONS[group] ?? KeyRound;
              return (
                <section key={group} className="overflow-hidden rounded-lg border border-border">
                  <div className="flex items-start gap-3 border-b border-border/60 bg-muted/30 p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">{title}</p>
                        <StatusChip status={groupStatus(fields)} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
                    </div>
                  </div>
                  <div className="grid gap-4 p-4 sm:grid-cols-2">{fields.map(renderField)}</div>
                  {group === "ai" && (
                    <div className="border-t border-border/60 p-4">
                      <AiVerifyPanel
                        onPickModel={(model) => setDraft((d) => ({ ...d, "ai.model": model }))}
                        onModels={setDiscoveredModels}
                      />
                    </div>
                  )}
                </section>
              );
            })}
            <div className="sticky bottom-0 -mx-6 -mb-6 flex items-center justify-between gap-3 border-t border-border bg-card/95 px-6 py-3 backdrop-blur">
              <p className="text-xs text-muted-foreground">
                {pendingCount === 0
                  ? "All changes saved"
                  : `${pendingCount} unsaved change${pendingCount === 1 ? "" : "s"}`}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pendingCount === 0 || mutation.isPending}
                  onClick={onReset}
                >
                  Discard
                </Button>
                <Button type="submit" disabled={pendingCount === 0 || mutation.isPending}>
                  {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save changes
                </Button>
              </div>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

interface AiVerifyResult {
  ok: boolean;
  configured: boolean;
  provider: string;
  currentModel: string;
  models: string[];
  limits?: Record<string, string>;
  error?: string;
}

/** On-demand "Verify" for the AI integration: confirms the key and lists accessible models. */
function AiVerifyPanel({
  onPickModel,
  onModels,
}: {
  onPickModel: (model: string) => void;
  onModels?: (models: string[]) => void;
}) {
  const verify = useMutation({
    mutationFn: () => apiClient.get<AiVerifyResult>("/integrations/ai/verify"),
    onSuccess: (data) => {
      if (data.ok && data.models.length > 0) onModels?.(data.models);
    },
  });
  const r = verify.data;

  return (
    <div className="rounded-md border border-border bg-muted/20 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">Verify connection</p>
          <p className="text-xs text-muted-foreground">
            Checks the saved key against the provider and lists the models it can use. Save changes
            first — this tests the stored key, not unsaved edits.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          disabled={verify.isPending}
          onClick={() => verify.mutate()}
        >
          {verify.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Verify
        </Button>
      </div>

      {verify.isError && (
        <p className="mt-3 text-xs text-destructive">
          {errMsg(verify.error, "Verification request failed")}
        </p>
      )}

      {r && !verify.isPending && (
        <div className="mt-3 space-y-2 text-xs">
          {r.ok ? (
            <>
              <p className="font-medium text-emerald-600 dark:text-emerald-400">
                ✓ Connected to {r.provider}
                {r.currentModel ? ` · current model: ${r.currentModel}` : ""}
              </p>
              {r.models.length > 0 ? (
                <div>
                  <p className="mb-1 text-muted-foreground">
                    {r.models.length} model{r.models.length === 1 ? "" : "s"} available — click one
                    to use it:
                  </p>
                  <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                    {r.models.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onPickModel(m)}
                        className="rounded border border-border bg-background px-2 py-0.5 font-mono text-[11px] hover:border-primary hover:text-primary"
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">The provider returned no model list.</p>
              )}
              {r.limits && Object.keys(r.limits).length > 0 && (
                <div className="text-muted-foreground">
                  <p className="mb-0.5">Rate limits:</p>
                  <ul className="font-mono">
                    {Object.entries(r.limits).map(([k, v]) => (
                      <li key={k}>
                        {k}: {v}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <p className="text-destructive">
              {r.configured
                ? `✕ ${r.error ?? "Verification failed"}`
                : "No API key is configured yet. Enter a key, save, then verify."}
            </p>
          )}
        </div>
      )}
    </div>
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

/** Enable/disable SMS two-factor sign-in for the current user. */
function TwoFactorSection({ me }: { me?: CurrentUser }) {
  const qc = useQueryClient();
  const enabled = !!me?.twoFactorEnabled;
  const hasPhone = !!me?.phone;
  const [mode, setMode] = useState<"enable" | "disable" | null>(null);
  const [code, setCode] = useState("");
  const [sentHint, setSentHint] = useState("");

  const reset = () => {
    setMode(null);
    setCode("");
    setSentHint("");
  };

  const requestSetup = useMutation({
    mutationFn: () => authApi.requestTwoFactorSetup(),
    onSuccess: (res) => setSentHint(res.phoneHint),
    onError: (error) => {
      reset();
      toast.error(errMsg(error, "Could not send a code"));
    },
  });

  const confirm = useMutation({
    mutationFn: () =>
      mode === "disable" ? authApi.disableTwoFactor(code) : authApi.enableTwoFactor(code),
    onSuccess: () => {
      toast.success(mode === "disable" ? "Two-factor turned off" : "Two-factor turned on");
      reset();
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error) => {
      setCode("");
      toast.error(errMsg(error, "That code was incorrect or expired"));
    },
  });

  const start = (next: "enable" | "disable") => {
    setMode(next);
    setCode("");
    setSentHint("");
    requestSetup.mutate();
  };

  const submit = () => {
    if (!/^\d{6}$/.test(code)) return toast.error("Enter the 6-digit code");
    confirm.mutate();
  };

  return (
    <div className="space-y-3 border-t pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            Two-factor authentication (SMS)
            <Badge
              variant="outline"
              className={
                enabled
                  ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
              }
            >
              {enabled ? "On" : "Off"}
            </Badge>
          </p>
          <p className="text-sm text-muted-foreground">
            Require a code texted to your phone when signing in with a password.
          </p>
        </div>
        {mode === null &&
          (enabled ? (
            <Button
              variant="outline"
              size="sm"
              disabled={requestSetup.isPending}
              onClick={() => start("disable")}
            >
              {requestSetup.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Turn off
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={!hasPhone || requestSetup.isPending}
              onClick={() => start("enable")}
            >
              {requestSetup.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Turn on
            </Button>
          ))}
      </div>

      {!enabled && !hasPhone && mode === null && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Add a phone number to your profile first — codes are sent there.
        </p>
      )}

      {mode !== null && (
        <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">
            {requestSetup.isPending ? (
              "Sending a code…"
            ) : (
              <>
                Enter the 6-digit code we texted to{" "}
                <span className="font-medium text-foreground">{sentHint || me?.phone}</span> to{" "}
                {mode === "disable" ? "turn off" : "turn on"} two-factor.
              </>
            )}
          </p>
          <InputOTP
            maxLength={6}
            value={code}
            onChange={setCode}
            onComplete={submit}
            disabled={requestSetup.isPending || confirm.isPending}
          >
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={confirm.isPending || requestSetup.isPending || code.length !== 6}
              onClick={submit}
            >
              {confirm.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "disable" ? "Confirm & turn off" : "Confirm & turn on"}
            </Button>
            <Button variant="ghost" size="sm" onClick={reset} disabled={confirm.isPending}>
              Cancel
            </Button>
            <Button
              variant="link"
              size="sm"
              className="ml-auto"
              disabled={requestSetup.isPending}
              onClick={() => requestSetup.mutate()}
            >
              Resend code
            </Button>
          </div>
        </div>
      )}
    </div>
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

        <TwoFactorSection me={meQuery.data} />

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
