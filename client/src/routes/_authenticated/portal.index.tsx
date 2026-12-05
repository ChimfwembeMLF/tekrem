import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  FolderKanban,
  LifeBuoy,
  Wallet,
  FileText,
  ArrowRight,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import { StatusBadge } from "@/components/erp/data-page";
import {
  PortalEmpty,
  PortalLoader,
  PortalSection,
  PortalTile,
  ProgressBar,
} from "@/components/erp/portal-kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  invoiceBalance,
  isOpenProject,
  isOpenTicket,
  quoteNeedsResponse,
  portalClientQuery,
  portalInvoicesQuery,
  portalProjectsQuery,
  portalQuotesQuery,
  portalTicketsQuery,
} from "@/features/portal";
import { humanize, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/")({
  component: PortalOverview,
});

function PortalOverview() {
  const clients = useQuery(portalClientQuery);
  const projects = useQuery(portalProjectsQuery);
  const invoices = useQuery(portalInvoicesQuery);
  const tickets = useQuery(portalTicketsQuery);
  const quotes = useQuery(portalQuotesQuery);

  const client = clients.data?.data?.[0] ?? null;
  const projectRows = projects.data?.data ?? [];
  const invoiceRows = invoices.data?.data ?? [];
  const ticketRows = tickets.data?.data ?? [];
  const quoteRows = quotes.data?.data ?? [];

  const outstanding = invoiceRows.reduce((s, i) => s + invoiceBalance(i), 0);
  const unpaidCount = invoiceRows.filter((i) => invoiceBalance(i) > 0).length;
  const openProjects = projectRows.filter(isOpenProject).length;
  const openTickets = ticketRows.filter(isOpenTicket).length;
  const quotesAwaiting = quoteRows.filter(quoteNeedsResponse).length;

  if (clients.isLoading) return <PortalLoader />;

  const actions: { to: string; label: string; tone?: "warn" }[] = [];
  if (quotesAwaiting > 0)
    actions.push({
      to: "/portal/quotes",
      label: `${quotesAwaiting} quotation${quotesAwaiting > 1 ? "s" : ""} awaiting your response`,
    });
  if (unpaidCount > 0)
    actions.push({
      to: "/portal/invoices",
      label: `${unpaidCount} invoice${unpaidCount > 1 ? "s" : ""} with a balance due — ${money(outstanding)}`,
      tone: "warn",
    });
  if (openTickets > 0)
    actions.push({
      to: "/portal/support",
      label: `${openTickets} open support request${openTickets > 1 ? "s" : ""}`,
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
          Welcome{client?.name ? `, ${client.name}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground">Your work with Tekrem at a glance.</p>
      </div>

      {actions.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2">
            <AlertCircle className="h-4 w-4 text-amber-500" />
            <CardTitle className="font-display text-base">Action needed</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/60 p-0">
            {actions.map((a) => (
              <Link
                key={a.to + a.label}
                to={a.to as never}
                className="flex items-center justify-between gap-3 px-6 py-3 text-sm hover:bg-muted/40"
              >
                <span className={a.tone === "warn" ? "font-medium text-amber-600" : "font-medium"}>
                  {a.label}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PortalTile icon={<FolderKanban className="h-5 w-5" />} label="Active projects" value={openProjects} />
        <PortalTile
          icon={<FileText className="h-5 w-5" />}
          label="Quotes to review"
          value={quotesAwaiting}
          tone={quotesAwaiting > 0 ? "warn" : "default"}
        />
        <PortalTile
          icon={<Wallet className="h-5 w-5" />}
          label="Outstanding"
          value={money(outstanding)}
          tone={outstanding > 0 ? "warn" : "default"}
        />
        <PortalTile icon={<LifeBuoy className="h-5 w-5" />} label="Open requests" value={openTickets} />
      </div>

      <PortalSection title="Recent projects" action={<SeeAll to="/portal/projects" />}>
        {projectRows.slice(0, 4).map((p) => (
          <div key={p.id} className="space-y-2 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="truncate text-sm font-medium">{p.name}</p>
              <StatusBadge value={p.status} />
            </div>
            <ProgressBar value={p.progress ?? 0} />
          </div>
        ))}
        {projectRows.length === 0 && <PortalEmpty>No projects yet.</PortalEmpty>}
      </PortalSection>

      <PortalSection title="Recent quotations" action={<SeeAll to="/portal/quotes" />}>
        {quoteRows.slice(0, 4).map((q) => (
          <div key={q.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{q.title}</p>
              <p className="text-xs text-muted-foreground">
                {q.quoteNumber} · {money(q.total, q.currency ?? undefined)}
              </p>
            </div>
            <StatusBadge value={q.status} />
          </div>
        ))}
        {quoteRows.length === 0 && <PortalEmpty>No quotations yet.</PortalEmpty>}
      </PortalSection>

      <PortalSection title="Recent invoices" action={<SeeAll to="/portal/invoices" />}>
        {invoiceRows.slice(0, 4).map((i) => (
          <div key={i.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{i.invoiceNumber}</p>
              <p className="text-xs text-muted-foreground">
                {i.dueDate ? `Due ${shortDate(i.dueDate)}` : "—"}
              </p>
            </div>
            <span className="flex items-center gap-2">
              <span className="text-sm font-medium">{money(i.total, i.currency ?? undefined)}</span>
              <StatusBadge value={i.status} />
            </span>
          </div>
        ))}
        {invoiceRows.length === 0 && <PortalEmpty>No invoices yet.</PortalEmpty>}
      </PortalSection>

      <PortalSection title="Recent requests" action={<SeeAll to="/portal/support" />}>
        {ticketRows.slice(0, 4).map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{t.subject}</p>
              <p className="text-xs text-muted-foreground">
                {t.ticketNumber} · {humanize(t.priority)}
              </p>
            </div>
            <StatusBadge value={t.status} />
          </div>
        ))}
        {ticketRows.length === 0 && <PortalEmpty>No support requests yet.</PortalEmpty>}
      </PortalSection>
    </div>
  );
}

function SeeAll({ to }: { to: string }) {
  return (
    <Link
      to={to as never}
      className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
    >
      See all <ArrowRight className="h-3 w-3" />
    </Link>
  );
}
