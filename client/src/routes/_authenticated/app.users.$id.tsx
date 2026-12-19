import { createFileRoute } from "@tanstack/react-router";
import { UserRound } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { useResourceList } from "@/features/records";
import { useUserRoles, useUsers } from "@/features/users";
import { humanize, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/users/$id")({
  head: () => ({ meta: [{ title: "Team member — Tekrem" }] }),
  component: UserDetail,
});

function UserDetail() {
  const { id } = Route.useParams();
  const users = useUsers({ take: 500 });
  const roles = useUserRoles(id);
  // The employee record (if any) linked to this account, for an at-a-glance HR link.
  const employees = useResourceList("employees", { userId: id, take: 1 });

  if (users.isPending) return <DetailLoader />;
  const u = users.data?.data.find((row) => row.id === id);
  if (!u) return <DetailNotFound label="team member" />;

  const employee = (employees.data?.data ?? [])[0] as any;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/users" label="Team" />
        <DetailHeader
          icon={<UserRound className="h-5 w-5" />}
          title={u.fullName || u.email}
          subtitle={u.jobTitle}
          right={<StatusBadge value={u.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Account</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Email" value={u.email} />
          <DetailField label="Phone" value={u.phone} />
          <DetailField label="Job title" value={u.jobTitle} />
          <DetailField label="Status" value={humanize(u.status)} />
          <DetailField label="Joined" value={shortDate(u.createdAt)} />
          <DetailField
            label="Roles"
            value={
              roles.data?.roles.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {roles.data.roles.map((r) => (
                    <Badge key={r} variant="secondary">
                      {humanize(r)}
                    </Badge>
                  ))}
                </div>
              ) : roles.isPending ? (
                "…"
              ) : (
                "No roles"
              )
            }
          />
        </CardContent>
      </Card>

      <DetailSection title="Employee record">
        <div className="divide-y divide-border/60">
          {employee ? (
            <DetailLinkRow
              to="/app/hr/$id"
              params={{ id: employee.id }}
              primary={employee.fullName}
              secondary={
                [employee.jobTitle, employee.department].filter(Boolean).join(" · ") || undefined
              }
              right={<StatusBadge value={employee.employmentStatus} />}
            />
          ) : (
            <DetailEmpty>This account is not linked to an employee record.</DetailEmpty>
          )}
        </div>
      </DetailSection>
    </div>
  );
}
