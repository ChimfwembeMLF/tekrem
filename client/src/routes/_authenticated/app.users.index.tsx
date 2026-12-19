import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Sheet as Dialog,
  SheetContent as DialogContent,
  SheetDescription as DialogDescription,
  SheetFooter as DialogFooter,
  SheetHeader as DialogHeader,
  SheetTitle as DialogTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";
import { toast } from "sonner";
import { humanize } from "@/lib/erp";
import { useHasRole } from "@/features/auth";
import type { AppRole } from "@/features/auth";
import { useSetRoles, useSetStatus, useUserRoles, useUsers } from "@/features/users";
import type { UserProfile } from "@/features/users";

export const Route = createFileRoute("/_authenticated/app/users/")({
  head: () => ({ meta: [{ title: "Team — Tekrem" }] }),
  component: UsersPage,
});

const ALL_ROLES: AppRole[] = [
  "super_admin",
  "managing_director",
  "creative_director",
  "production_manager",
  "graphic_designer",
  "brand_specialist",
  "sales_executive",
  "marketing_officer",
  "receptionist",
  "finance_officer",
  "inventory_officer",
  "machine_operator",
  "print_operator",
  "driver",
  "customer",
];

function statusBadge(status: UserProfile["status"]) {
  if (status === "active") return <Badge className="text-[10px]">Active</Badge>;
  if (status === "disabled")
    return (
      <Badge variant="destructive" className="text-[10px]">
        Disabled
      </Badge>
    );
  return (
    <Badge variant="outline" className="text-[10px]">
      {humanize(status)}
    </Badge>
  );
}

function UsersPage() {
  const users = useUsers();
  const canManage = useHasRole("super_admin");
  const [selected, setSelected] = useState<UserProfile | null>(null);
  const rows = users.data?.data ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Team</h1>
        <p className="text-sm text-muted-foreground">Everyone with access to Tekrem.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <Users className="h-4 w-4 text-primary" /> Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Job title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                {canManage && <TableHead className="text-right">Manage</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.isPending &&
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Skeleton className="h-4 w-32" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-16" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <Skeleton className="ml-auto h-8 w-20" />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              {rows?.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    <Link
                      to="/app/users/$id"
                      params={{ id: r.id }}
                      className="hover:text-primary hover:underline"
                    >
                      {r.fullName || "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{r.email}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.jobTitle ?? "—"}</TableCell>
                  <TableCell>{statusBadge(r.status)}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelected(r)}>
                        Manage
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {rows?.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={canManage ? 5 : 4}
                    className="text-center text-sm text-muted-foreground"
                  >
                    No users yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="space-y-3 md:hidden">
            {users.isPending &&
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            {rows?.map((r) => (
              <div key={r.id} className="rounded-xl border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to="/app/users/$id"
                      params={{ id: r.id }}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {r.fullName || "—"}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{r.email}</p>
                  </div>
                  {statusBadge(r.status)}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {r.jobTitle ?? "—"} · joined {new Date(r.createdAt).toLocaleDateString()}
                </p>
                {canManage && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() => setSelected(r)}
                  >
                    Manage
                  </Button>
                )}
              </div>
            ))}
            {rows?.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">No users yet.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {canManage && <ManageUserDialog user={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function ManageUserDialog({ user, onClose }: { user: UserProfile | null; onClose: () => void }) {
  const rolesQuery = useUserRoles(user?.id ?? null);
  const setRoles = useSetRoles();
  const setStatus = useSetStatus();
  const [selectedRoles, setSelectedRoles] = useState<AppRole[]>([]);

  useEffect(() => {
    if (rolesQuery.data) setSelectedRoles(rolesQuery.data.roles);
  }, [rolesQuery.data]);

  if (!user) return null;

  const toggle = (role: AppRole, on: boolean) =>
    setSelectedRoles((current) =>
      on ? [...new Set([...current, role])] : current.filter((r) => r !== role),
    );

  const handleSaveRoles = async () => {
    try {
      await setRoles.mutateAsync({ id: user.id, roles: selectedRoles });
      toast.success("Roles updated");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update roles");
    }
  };

  const handleStatus = async (enabled: boolean) => {
    try {
      await setStatus.mutateAsync({ id: user.id, status: enabled ? "active" : "disabled" });
      toast.success(enabled ? "User enabled" : "User disabled — sessions revoked");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change status");
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Manage {user.fullName || user.email}</DialogTitle>
          <DialogDescription>Assign roles and control account access.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between rounded-lg border border-border p-3">
          <div>
            <Label className="text-sm font-medium">Account active</Label>
            <p className="text-xs text-muted-foreground">
              Disabling revokes all sessions immediately.
            </p>
          </div>
          <Switch
            checked={user.status === "active"}
            disabled={
              setStatus.isPending ||
              user.status === "pending_verification" ||
              user.status === "unclaimed"
            }
            onCheckedChange={handleStatus}
          />
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Roles</Label>
          {rolesQuery.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto">
              {ALL_ROLES.map((role) => (
                <label key={role} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={selectedRoles.includes(role)}
                    onCheckedChange={(v) => toggle(role, v === true)}
                  />
                  {humanize(role)}
                </label>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSaveRoles} disabled={setRoles.isPending || rolesQuery.isPending}>
            Save roles
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
