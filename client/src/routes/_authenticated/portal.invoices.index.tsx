import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/data-page";
import {
  FilterChips,
  PortalEmpty,
  PortalListSkeleton,
  PortalTile,
} from "@/components/erp/portal-kit";
import { Receipt, Wallet, CheckCircle2 } from "lucide-react";
import { invoiceBalance, portalInvoicesQuery } from "@/features/portal";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/invoices/")({
  component: PortalInvoices,
});

function PortalInvoices() {
  const invoices = useQuery(portalInvoicesQuery);
  const all = invoices.data?.data ?? [];
  const [filter, setFilter] = useState("all");

  const billed = all.reduce((s, i) => s + Number(i.total ?? 0), 0);
  const paid = all.reduce((s, i) => s + Number(i.amountPaid ?? 0), 0);
  const outstanding = all.reduce((s, i) => s + invoiceBalance(i), 0);
  const unpaidCount = all.filter((i) => invoiceBalance(i) > 0).length;

  const rows = all.filter((i) => {
    if (filter === "unpaid") return invoiceBalance(i) > 0;
    if (filter === "paid") return invoiceBalance(i) <= 0;
    return true;
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Invoices</h1>
        <p className="text-sm text-muted-foreground">Your billing history and balances.</p>
      </div>

      {all.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <PortalTile
            icon={<Receipt className="h-5 w-5" />}
            label="Total billed"
            value={money(billed)}
          />
          <PortalTile
            icon={<CheckCircle2 className="h-5 w-5" />}
            label="Paid"
            value={money(paid)}
          />
          <PortalTile
            icon={<Wallet className="h-5 w-5" />}
            label="Outstanding"
            value={money(outstanding)}
            tone={outstanding > 0 ? "warn" : "default"}
          />
        </div>
      )}

      {all.length > 0 && (
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: all.length },
            { value: "unpaid", label: "Unpaid", count: unpaidCount },
            { value: "paid", label: "Settled" },
          ]}
        />
      )}

      {invoices.isLoading && <PortalListSkeleton />}

      {!invoices.isLoading && rows.length === 0 && (
        <Card>
          <CardContent className="p-6">
            <PortalEmpty>
              {all.length === 0 ? "No invoices yet." : "Nothing here right now."}
            </PortalEmpty>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {rows.map((i) => {
          const balance = invoiceBalance(i);
          return (
            <Link key={i.id} to="/portal/invoices/$id" params={{ id: i.id }} className="block">
              <Card className="transition hover:border-primary/40">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{i.invoiceNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        Issued {shortDate(i.issueDate)} · Due {shortDate(i.dueDate)}
                      </p>
                    </div>
                    <StatusBadge value={i.status} />
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-2 border-t border-border/60 pt-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-sm font-medium">
                        {money(i.total, i.currency ?? undefined)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Balance due</p>
                      <p
                        className={`text-sm font-semibold ${
                          balance > 0 ? "text-amber-500" : "text-emerald-500"
                        }`}
                      >
                        {money(balance, i.currency ?? undefined)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
