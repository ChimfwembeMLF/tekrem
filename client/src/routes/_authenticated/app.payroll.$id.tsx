import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import {
  DetailBack,
  DetailEmpty,
  DetailField,
  DetailHeader,
  DetailLinkRow,
  DetailLoader,
  DetailNotFound,
  DetailSection,
} from "@/components/erp/detail-kit";
import { StatusBadge } from "@/components/erp/data-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";
import { money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/payroll/$id")({
  head: () => ({ meta: [{ title: "Payroll run — Tekrem" }] }),
  component: PayrollRunDetail,
});

const sum = (rows: any[], key: string) => rows.reduce((total, r) => total + Number(r[key] ?? 0), 0);

function PayrollRunDetail() {
  const { id } = Route.useParams();
  // Payroll reads return raw snake_case rows (no PageDto, no GET-by-id), as the HR workspace uses.
  const runs = useQuery({
    queryKey: ["payroll-runs"],
    queryFn: () => apiClient.get<any[]>("/payroll-runs"),
  });
  const items = useQuery({
    queryKey: ["payroll-items"],
    queryFn: () => apiClient.get<any[]>("/payroll-items"),
  });

  if (runs.isPending) return <DetailLoader />;
  const run = (runs.data ?? []).find((r) => r.id === id);
  if (!run) return <DetailNotFound label="payroll run" />;

  const lines = (items.data ?? []).filter((i) => i.run_id === id);

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/hr" label="Human resources" />
        <DetailHeader
          icon={<Wallet className="h-5 w-5" />}
          title={`Payroll · ${String(run.period).slice(0, 7)}`}
          subtitle={run.payment_reference ? `Ref ${run.payment_reference}` : undefined}
          right={<StatusBadge value={run.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Summary</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <DetailField label="Employees" value={lines.length || null} />
          <DetailField
            label="Gross pay"
            value={lines.length ? money(sum(lines, "gross_pay")) : null}
          />
          <DetailField label="PAYE" value={lines.length ? money(sum(lines, "paye")) : null} />
          <DetailField
            label="NAPSA (employee)"
            value={lines.length ? money(sum(lines, "napsa_employee")) : null}
          />
          <DetailField
            label="NHIMA (employee)"
            value={lines.length ? money(sum(lines, "nhima_employee")) : null}
          />
          <DetailField label="Net pay" value={lines.length ? money(sum(lines, "net_pay")) : null} />
          <DetailField label="Created" value={run.created_at ? shortDate(run.created_at) : null} />
          <DetailField
            label="Approved"
            value={run.approved_at ? shortDate(run.approved_at) : null}
          />
          <DetailField label="Paid" value={run.paid_at ? shortDate(run.paid_at) : null} />
        </CardContent>
      </Card>

      <DetailSection title="Payslips" count={lines.length}>
        <div className="divide-y divide-border/60">
          {lines.map((i) => (
            <DetailLinkRow
              key={i.id}
              to={i.employee_id ? "/app/hr/$id" : undefined}
              params={i.employee_id ? { id: i.employee_id } : undefined}
              primary={i.employee_name}
              secondary={`Gross ${money(Number(i.gross_pay))} · PAYE ${money(Number(i.paye))}`}
              right={<span className="text-sm font-medium">{money(Number(i.net_pay))}</span>}
            />
          ))}
          {lines.length === 0 && <DetailEmpty>No payslips in this run.</DetailEmpty>}
        </div>
      </DetailSection>
    </div>
  );
}
