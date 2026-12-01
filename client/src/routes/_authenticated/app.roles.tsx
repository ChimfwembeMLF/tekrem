import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { humanize } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/roles")({
  head: () => ({
    meta: [
      { title: "Roles — Tekrem" },
      { name: "description", content: "What each role can do and who holds it." },
    ],
  }),
  component: RolesPage,
});

const ROLES: [string, string][] = [
  ["super_admin", "Full access to everything, including user and role management."],
  ["managing_director", "Full access; receives all key alerts and can delete records."],
  ["creative_director", "Design briefs, approvals, projects. Gets approval alerts."],
  ["production_manager", "Production jobs, machines, stock alerts."],
  ["graphic_designer", "Design work, boards and cards."],
  ["brand_specialist", "Design work, boards and cards."],
  ["sales_executive", "Clients, leads, quotations; release and invoice alerts."],
  ["marketing_officer", "Clients, leads and campaigns."],
  ["receptionist", "Clients and support tickets."],
  ["finance_officer", "Invoices, payments, expenses; milestone billing alerts."],
  ["inventory_officer", "Inventory, procurement, low-stock alerts."],
  ["machine_operator", "Production jobs assigned to them."],
  ["print_operator", "Print runs and production jobs."],
  ["driver", "Deliveries and dispatch."],
  ["customer", "Client portal only: their own projects, invoices and tickets."],
];

function RolesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight">
          <ShieldCheck className="h-6 w-6 text-primary" />
          Roles
        </h1>
        <p className="text-sm text-muted-foreground">
          Access is enforced by the system for every record. Assign roles on the Users page.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead>Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROLES.map(([r, d]) => (
                <TableRow key={r}>
                  <TableCell className="font-medium">{humanize(r)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{d}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="divide-y divide-border md:hidden">
            {ROLES.map(([r, d]) => (
              <div key={r} className="p-4">
                <p className="font-medium">{humanize(r)}</p>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
