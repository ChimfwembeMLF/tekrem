import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { money } from "@/lib/erp";

export function PortalBack({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to as never}
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> {children}
    </Link>
  );
}

export function PortalKV({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="divide-y divide-border/60">
      {rows.map(([k, v], i) => (
        <div key={i} className="flex items-start justify-between gap-4 py-2.5">
          <dt className="text-sm text-muted-foreground">{k}</dt>
          <dd className="max-w-[60%] text-right text-sm font-medium">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PortalLineItemsCard({
  items,
  currency,
}: {
  items: Array<{
    id: string;
    description: string;
    quantity: string | number;
    unitPrice: string | number;
    lineTotal: string | number;
  }>;
  currency?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-lg">Line items</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border/60 p-0">
        {items.length === 0 && (
          <p className="px-6 py-6 text-center text-sm text-muted-foreground">
            No line items on this document.
          </p>
        )}
        {items.map((it) => (
          <div key={it.id} className="flex items-start justify-between gap-3 px-6 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{it.description}</p>
              <p className="text-xs text-muted-foreground">
                {Number(it.quantity)} × {money(Number(it.unitPrice), currency)}
              </p>
            </div>
            <span className="shrink-0 text-sm font-medium">
              {money(Number(it.lineTotal), currency)}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function PortalTile({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  tone?: "default" | "warn";
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            tone === "warn" ? "bg-amber-500/15 text-amber-500" : "bg-primary/10 text-primary"
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="truncate text-lg font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function PortalSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="font-display text-lg">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent className="divide-y divide-border/60">{children}</CardContent>
    </Card>
  );
}

export function PortalEmpty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

export function PortalLoader() {
  return (
    <div className="grid place-items-center py-24">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}

export function PortalError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="py-16 text-center">
      <p className="text-sm text-muted-foreground">We couldn't load this right now.</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 text-sm font-medium text-primary hover:underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function PortalListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border/60 p-4">
          <div className="mb-3 h-4 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-muted/70" />
        </div>
      ))}
    </div>
  );
}

export function FilterChips({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string; count?: number }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              active
                ? "border-transparent bg-brand-gradient text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {o.label}
            {typeof o.count === "number" && (
              <span className={active ? "ml-1 opacity-80" : "ml-1 opacity-60"}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-brand-gradient transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}
