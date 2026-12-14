import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "@/components/erp/data-page";
import { FilterChips, PortalEmpty, PortalListSkeleton } from "@/components/erp/portal-kit";
import {
  portalQuotesQuery,
  quoteNeedsResponse,
  respondToQuote,
  type PortalQuote,
} from "@/features/portal";
import { ApiError } from "@/lib/api-client";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/quotes/")({
  component: PortalQuotes,
});

function PortalQuotes() {
  const qc = useQueryClient();
  const quotes = useQuery(portalQuotesQuery);
  const rows = quotes.data?.data ?? [];

  const [filter, setFilter] = useState("all");
  const [pending, setPending] = useState<{
    quote: PortalQuote;
    action: "accept" | "reject";
  } | null>(null);

  const counts = useMemo(() => {
    const awaiting = rows.filter(quoteNeedsResponse).length;
    return { all: rows.length, sent: awaiting };
  }, [rows]);

  const shown = rows.filter((q) => {
    if (filter === "all") return true;
    if (filter === "sent") return q.status === "sent";
    return q.status === filter;
  });

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "reject" }) =>
      respondToQuote(id, action),
    onSuccess: (_d, v) => {
      toast.success(v.action === "accept" ? "Quotation accepted" : "Quotation declined");
      setPending(null);
      qc.invalidateQueries({ queryKey: ["portal", "quotes"] });
    },
    onError: (e) =>
      toast.error(e instanceof ApiError ? e.message : "Could not update the quotation"),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Quotations</h1>
        <p className="text-sm text-muted-foreground">
          Review and respond to proposals from Tekrem.
        </p>
      </div>

      <FilterChips
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: counts.all },
          { value: "sent", label: "Awaiting you", count: counts.sent },
          { value: "accepted", label: "Accepted" },
          { value: "rejected", label: "Declined" },
        ]}
      />

      {quotes.isLoading ? (
        <PortalListSkeleton />
      ) : shown.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <PortalEmpty>
              {filter === "all" ? "No quotations yet." : "Nothing here right now."}
            </PortalEmpty>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {shown.map((q) => (
            <Card key={q.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to="/portal/quotes/$id"
                    params={{ id: q.id }}
                    className="min-w-0 hover:underline"
                  >
                    <p className="truncate font-medium">{q.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {q.quoteNumber} · valid until {shortDate(q.validUntil)}
                    </p>
                  </Link>
                  <StatusBadge value={q.status} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                  <span className="text-lg font-semibold">
                    {money(q.total, q.currency ?? undefined)}
                  </span>
                  {quoteNeedsResponse(q) && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPending({ quote: q, action: "reject" })}
                      >
                        <X className="mr-1 h-4 w-4" />
                        Decline
                      </Button>
                      <Button size="sm" onClick={() => setPending({ quote: q, action: "accept" })}>
                        <Check className="mr-1 h-4 w-4" />
                        Accept
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.action === "accept" ? "Accept this quotation?" : "Decline this quotation?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.action === "accept"
                ? `Accepting ${pending?.quote.quoteNumber} lets our team start the work. You can't undo this here.`
                : `Declining ${pending?.quote.quoteNumber} tells our team you won't be proceeding.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={respond.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (pending) respond.mutate({ id: pending.quote.id, action: pending.action });
              }}
              disabled={respond.isPending}
            >
              {respond.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {pending?.action === "accept" ? "Accept" : "Decline"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
