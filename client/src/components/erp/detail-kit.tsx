import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Shared building blocks for record detail ($id) pages. */

export function DetailLoader() {
  return (
    <div className="grid place-items-center py-24">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}

export function DetailNotFound({ label }: { label: string }) {
  return (
    <Card>
      <CardContent className="py-10 text-center text-sm text-muted-foreground">
        This {label} could not be found.
      </CardContent>
    </Card>
  );
}

export function DetailBack({ to, label }: { to: string; label: string }) {
  return (
    <Button variant="ghost" size="sm" className="-ml-2 mb-2" asChild>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <Link to={to as any}>
        <ArrowLeft className="mr-1 h-4 w-4" /> {label}
      </Link>
    </Button>
  );
}

export function DetailHeader({
  icon,
  title,
  subtitle,
  right,
}: {
  icon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </span>
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

export function DetailField({ label, value }: { label: string; value: ReactNode }) {
  if (value == null || value === "") return null;
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-sm">{value}</div>
    </div>
  );
}

export function DetailSection({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="font-display text-lg">{title}</CardTitle>
        {count != null && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {count}
          </span>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function DetailEmpty({ children }: { children: ReactNode }) {
  return <p className="py-3 text-sm text-muted-foreground">{children}</p>;
}

export function DetailLinkRow({
  to,
  params,
  primary,
  secondary,
  right,
}: {
  to?: string;
  params?: Record<string, string>;
  primary: ReactNode;
  secondary?: ReactNode;
  right?: ReactNode;
}) {
  const body = (
    <>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium">{primary}</div>
        {secondary && <div className="truncate text-xs text-muted-foreground">{secondary}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {right}
        {to && <ArrowUpRight className="h-4 w-4 text-muted-foreground" />}
      </div>
    </>
  );
  const cls = "flex items-center justify-between gap-3 py-3";
  return to ? (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Link to={to as any} params={params as any} className={`${cls} transition-colors hover:text-primary-glow`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
