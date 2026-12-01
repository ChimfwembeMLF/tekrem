import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Landmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listRecords } from "@/features/records";
import { money, shortDate } from "@/lib/erp";

const bankOptions = queryOptions({
  queryKey: ["finance-bank"],
  queryFn: async () => {
    const [ledger, settings] = await Promise.all([
      listRecords("finance-ledger", { sort: "createdAt", order: "DESC", take: 1000 }),
      // payroll-settings lands in US3; tolerate the endpoint being absent until then.
      listRecords("payroll-settings", { take: 1 }).catch(() => ({ data: [] as any[] })),
    ]);
    return { entries: ledger.data as any[], settings: (settings.data[0] ?? null) as any };
  },
});

export const Route = createFileRoute("/_authenticated/app/finance/bank")({
  head: () => ({
    meta: [
      { title: "Bank balance — Tekrem" },
      {
        name: "description",
        content: "Recorded company bank balance, salary payments and statutory remittances.",
      },
      { property: "og:title", content: "Bank balance — Tekrem" },
      {
        property: "og:description",
        content: "Salary payments and PAYE, NAPSA and NHIMA remittances.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(bankOptions),
  component: BankPage,
});

function BankPage() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(bankOptions);
  const opening = data.settings?.openingBankBalance;
  const posted = data.entries.filter((e) => e.status === "posted");
  const due = data.entries.filter((e) => e.status === "due");
  const balance =
    opening == null ? null : Number(opening) + posted.reduce((s, e) => s + Number(e.amount), 0);
  // Remittance still posts through the Supabase RPC; replaced by the api in US3 (T105).
  const remit = async (id: string) => {
    const ref = prompt("Payment reference for this remittance");
    if (!ref) return;
    const { error } = await (supabase as any).rpc("finance_remit", { entry: id, ref });
    if (error) return toast.error(error.message);
    toast.success("Remittance recorded");
    qc.invalidateQueries({ queryKey: ["finance-bank"] });
  };
  return (
    <div className="space-y-8">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-primary">Finance</p>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold">
          <Landmark className="h-6 w-6 text-primary" />
          Bank balance
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Recorded balance only — payments are made through your bank, then recorded here.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        <div>
          <p className="text-xs text-muted-foreground">
            {data.settings?.bankAccountName || "Company account"}
          </p>
          <p className="text-2xl font-bold">{balance == null ? "Set up first" : money(balance)}</p>
          {opening != null && (
            <p className="text-xs text-muted-foreground">
              Opening {money(opening)} on {shortDate(data.settings?.openingBalanceDate)}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Due to ZRA, NAPSA, NHIMA</p>
          <p className="text-2xl font-bold">
            {money(Math.abs(due.reduce((s, e) => s + Number(e.amount), 0)))}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Balance after remittances</p>
          <p className="text-2xl font-bold">
            {balance == null ? "—" : money(balance + due.reduce((s, e) => s + Number(e.amount), 0))}
          </p>
        </div>
      </div>
      {due.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Remittances due</h2>
          <Table>
            <TableBody>
              {due.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{e.description}</TableCell>
                  <TableCell className="text-right">{money(-Number(e.amount))}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" onClick={() => remit(e.id)}>
                      Record payment
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Recorded transactions</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posted.map((e) => (
              <TableRow key={e.id}>
                <TableCell>{shortDate(e.entryDate)}</TableCell>
                <TableCell>{e.description}</TableCell>
                <TableCell className="font-mono text-xs">{e.reference ?? "—"}</TableCell>
                <TableCell className="text-right">{money(e.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!posted.length && (
          <p className="text-sm text-muted-foreground">
            Salary payments appear here when a payroll run is marked paid.
          </p>
        )}
      </section>
    </div>
  );
}
