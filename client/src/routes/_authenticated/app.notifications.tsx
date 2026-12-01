import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarkAllRead, useMarkRead, useNotifications } from "@/features/notifications";
import { humanize, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Tekrem" },
      {
        name: "description",
        content: "Role-based alerts for approvals, job status changes, stock and invoices.",
      },
      { property: "og:title", content: "Notifications — Tekrem" },
      {
        property: "og:description",
        content: "Role-based alerts for approvals, status changes, stock and invoices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  // Live updates arrive via the SSE stream mounted in app.tsx (US5); this page reads the list.
  const list = useNotifications(100);
  const markAll = useMarkAllRead();
  const markOne = useMarkRead();

  const rows = list.data?.data ?? [];
  const unread = rows.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight">
            <Bell className="h-6 w-6 text-primary" /> Notifications
          </h1>
          <p className="text-sm text-muted-foreground">
            Alerts routed to your roles — approvals, project and job status changes, stock and
            invoicing.
          </p>
        </div>
        <Button variant="outline" onClick={() => markAll.mutate()} disabled={!unread}>
          <CheckCheck className="mr-1 h-4 w-4" /> Mark all read {unread ? `(${unread})` : ""}
        </Button>
      </div>

      <div className="space-y-2">
        {list.isLoading &&
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        {rows.map((n) => {
          const body = (
            <CardContent className="flex items-start gap-3 p-4">
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-muted" : "bg-primary"}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{n.title}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {humanize(n.category)}
                  </Badge>
                </div>
                {n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {shortDate(n.createdAt)}
                </p>
              </div>
            </CardContent>
          );
          return (
            <Card
              key={n.id}
              className={`transition-colors hover:border-primary/40 ${n.read ? "opacity-70" : ""}`}
              onClick={() => !n.read && markOne.mutate(n.id)}
            >
              {n.link ? (
                <Link to={n.link} className="block">
                  {body}
                </Link>
              ) : (
                body
              )}
            </Card>
          );
        })}
        {!list.isLoading && rows.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              You're all caught up — no notifications yet.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
