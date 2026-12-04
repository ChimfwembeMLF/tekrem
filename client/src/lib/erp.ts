/**
 * App-wide default currency. Set once from the organization settings (see app shell) so every
 * `money()` call that doesn't carry a per-record currency reflects the configured currency.
 */
let defaultCurrency = "ZMW";
export const setDefaultCurrency = (code: string | null | undefined) => {
  if (code) defaultCurrency = code;
};
export const getDefaultCurrency = () => defaultCurrency;

export const money = (v: number | null | undefined, currency = defaultCurrency) =>
  `${currency} ${Number(v ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const shortDate = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const humanize = (v: string | null | undefined) =>
  v ? v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—";

export const docNumber = (prefix: string) =>
  `${prefix}-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}-${Math.floor(
    Math.random() * 9000 + 1000,
  )}`;

export const statusTone: Record<string, string> = {
  // generic good
  active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  won: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  accepted: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  done: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  paid: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  received: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  // in flight
  in_progress: "bg-primary/15 text-primary border-primary/30",
  printing: "bg-primary/15 text-primary border-primary/30",
  running: "bg-primary/15 text-primary border-primary/30",
  sent: "bg-primary/15 text-primary border-primary/30",
  partial: "bg-primary/15 text-primary border-primary/30",
  proposal: "bg-primary/15 text-primary border-primary/30",
  qualified: "bg-primary/15 text-primary border-primary/30",
  review: "bg-primary/15 text-primary border-primary/30",
  prepress: "bg-primary/15 text-primary border-primary/30",
  finishing: "bg-primary/15 text-primary border-primary/30",
  quality_check: "bg-primary/15 text-primary border-primary/30",
  // warning
  pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  on_hold: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  maintenance: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  overdue: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  blocked: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  probation: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  changes_requested: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  // bad
  lost: "bg-destructive/15 text-destructive border-destructive/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
  cancelled: "bg-destructive/15 text-destructive border-destructive/30",
  void: "bg-destructive/15 text-destructive border-destructive/30",
  expired: "bg-destructive/15 text-destructive border-destructive/30",
  terminated: "bg-destructive/15 text-destructive border-destructive/30",
  offline: "bg-destructive/15 text-destructive border-destructive/30",
};

export const toneFor = (s: string | null | undefined) =>
  (s && statusTone[s]) || "bg-muted text-muted-foreground border-border";

export const PRIORITIES = ["low", "medium", "high", "urgent"];

export const PROJECT_TYPES = [
  "software",
  "erp_implementation",
  "cloud_infrastructure",
  "cybersecurity",
  "managed_support",
  "consulting",
  "branding_creative",
  "print_production",
  "hybrid",
];

export const PHASE_TEMPLATES: Record<string, string[]> = {
  software: ["Discovery", "Requirements", "Design", "Development", "Testing", "Client acceptance", "Deployment", "Warranty & support"],
  erp_implementation: ["Discovery", "Process mapping", "Configuration", "Data migration", "Training", "Acceptance", "Go-live", "Support"],
  cloud_infrastructure: ["Assessment", "Architecture", "Procurement", "Implementation", "Validation", "Handover", "Monitoring"],
  cybersecurity: ["Scope", "Assessment", "Findings", "Remediation", "Retest", "Report", "Client sign-off"],
  managed_support: ["Onboarding", "Service setup", "Ongoing support", "Monthly review"],
  consulting: ["Discovery", "Analysis", "Recommendations", "Roadmap", "Handover"],
  branding_creative: ["Brief", "Concepts", "Internal review", "Client approval", "Final assets"],
  print_production: ["Quotation", "Artwork", "Approval", "Production", "Quality control", "Dispatch"],
  hybrid: ["Discovery", "Planning", "Delivery", "Acceptance", "Handover"],
};

Object.assign(statusTone, {
  on_track: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  at_risk: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  off_track: "bg-destructive/15 text-destructive border-destructive/30",
  open: "bg-primary/15 text-primary border-primary/30",
  triaged: "bg-primary/15 text-primary border-primary/30",
  waiting_client: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  resolved: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  closed: "bg-muted text-muted-foreground border-border",
  todo: "bg-muted text-muted-foreground border-border",
});
