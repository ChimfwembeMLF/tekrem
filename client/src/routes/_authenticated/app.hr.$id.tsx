import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { UserCog } from "lucide-react";
import { StatusBadge } from "@/components/erp/data-page";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord, useResourceList } from "@/features/records";
import { apiClient } from "@/lib/api-client";
import { humanize, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/hr/$id")({
  head: () => ({ meta: [{ title: "Employee — Tekrem" }] }),
  component: EmployeeDetail,
});

function EmployeeDetail() {
  const { id } = Route.useParams();
  const employee = useQuery({
    queryKey: ["records", "employees", id],
    queryFn: () => getRecord("employees", id),
  });
  const e = employee.data as any;

  const timesheets = useResourceList("timesheets", {
    employeeId: id,
    take: 20,
    sort: "workDate",
    order: "DESC",
  });
  const leave = useResourceList("leave-requests", {
    employeeId: id,
    take: 20,
    sort: "startDate",
    order: "DESC",
  });
  const manager = useQuery({
    queryKey: ["records", "employees", e?.managerId],
    queryFn: () => getRecord("employees", e.managerId),
    enabled: !!e?.managerId,
  });
  // Payroll items come back as raw snake_case rows (no PageDto); keep only this employee's.
  const payslips = useQuery({
    queryKey: ["payroll-items", "employee", id],
    queryFn: () => apiClient.get<any[]>("/payroll-items"),
  });

  if (employee.isLoading) return <DetailLoader />;
  if (!e) return <DetailNotFound label="employee" />;

  const tsRows = (timesheets.data?.data ?? []) as any[];
  const leaveRows = (leave.data?.data ?? []) as any[];
  const mgr = manager.data as any;
  const myPayslips = (payslips.data ?? []).filter(
    (p) => p.employee_id === id || (e.userId && p.user_id === e.userId),
  );

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/hr" label="Human resources" />
        <DetailHeader
          icon={<UserCog className="h-5 w-5" />}
          title={e.fullName}
          subtitle={[e.jobTitle, e.department].filter(Boolean).join(" · ") || e.employeeNumber}
          right={<StatusBadge value={e.employmentStatus} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Employee no." value={e.employeeNumber} />
          <DetailField label="Email" value={e.email} />
          <DetailField label="Phone" value={e.phone} />
          <DetailField label="Department" value={e.department} />
          <DetailField label="Job title" value={e.jobTitle} />
          <DetailField label="Manager" value={mgr?.fullName} />
          <DetailField label="Hired" value={e.hireDate ? shortDate(e.hireDate) : null} />
          <DetailField label="Salary" value={e.salary ? money(Number(e.salary)) : null} />
          <DetailField label="Annual leave (days)" value={e.annualLeaveDays} />
        </CardContent>
      </Card>

      <DetailSection title="Recent timesheets" count={tsRows.length}>
        <div className="divide-y divide-border/60">
          {tsRows.map((t) => (
            <DetailLinkRow
              key={t.id}
              primary={`${Number(t.hours)}h · ${t.workDate ? shortDate(t.workDate) : ""}`}
              secondary={t.description || (t.billable ? "Billable" : "Non-billable")}
              right={<StatusBadge value={t.approved ? "approved" : "pending"} />}
            />
          ))}
          {tsRows.length === 0 && <DetailEmpty>No timesheets logged yet.</DetailEmpty>}
        </div>
      </DetailSection>

      <DetailSection title="Leave requests" count={leaveRows.length}>
        <div className="divide-y divide-border/60">
          {leaveRows.map((l) => (
            <DetailLinkRow
              key={l.id}
              primary={`${humanize(l.leaveType)} · ${Number(l.days)} day(s)`}
              secondary={`${shortDate(l.startDate)} – ${shortDate(l.endDate)}`}
              right={<StatusBadge value={l.status} />}
            />
          ))}
          {leaveRows.length === 0 && <DetailEmpty>No leave requests.</DetailEmpty>}
        </div>
      </DetailSection>

      <DetailSection title="Payslips" count={myPayslips.length}>
        <div className="divide-y divide-border/60">
          {myPayslips.map((p) => (
            <DetailLinkRow
              key={p.id}
              to="/app/payroll/$id"
              params={{ id: p.run_id }}
              primary={money(Number(p.net_pay))}
              secondary={`Gross ${money(Number(p.gross_pay))} · PAYE ${money(Number(p.paye))}`}
            />
          ))}
          {myPayslips.length === 0 && <DetailEmpty>No payslips yet.</DetailEmpty>}
        </div>
      </DetailSection>
    </div>
  );
}
