import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { useSession } from "@/features/auth";
import { useUpdateMe, useUsers } from "@/features/users";
import { ApiError } from "@/lib/api-client";

export const Route = createFileRoute("/_authenticated/app/settings")({
  head: () => ({ meta: [{ title: "Settings — Tekrem" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useSession();
  const roles = user?.roles ?? [];
  // The full profile (phone etc.) comes from the users list, scoped to the signed-in user.
  const usersQuery = useUsers({ take: 1000 });
  const me = usersQuery.data?.data.find((u) => u.id === user?.id);
  const updateMe = useUpdateMe();

  const [fullName, setFullName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (me) {
      setFullName(me.fullName ?? "");
      setJobTitle(me.jobTitle ?? "");
      setPhone(me.phone ?? "");
    }
  }, [me]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    updateMe.mutate(
      { fullName: fullName.trim(), jobTitle: jobTitle.trim(), phone: phone.trim() },
      {
        onSuccess: () => toast.success("Profile updated"),
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Could not update profile"),
      },
    );
  };

  if (usersQuery.isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile and account.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display">Profile</CardTitle>
          <CardDescription>Displayed across the ERP and to your teammates.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="full">Full name</Label>
                <Input
                  id="full"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={100}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={user?.email ?? ""} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job">Job title</Label>
                <Input
                  id="job"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  maxLength={80}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={30}
                />
              </div>
            </div>
            <Button type="submit" disabled={updateMe.isPending}>
              {updateMe.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display">Roles & permissions</CardTitle>
          <CardDescription>Roles are assigned by a super administrator.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {roles.length === 0 ? (
              <Badge variant="outline">No roles assigned</Badge>
            ) : (
              roles.map((r) => (
                <Badge key={r} className="capitalize">
                  {r.replace(/_/g, " ")}
                </Badge>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display">Organization</CardTitle>
          <CardDescription>
            Tenant-wide settings (currency, tax, branding) will land here in the next phase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div>
              <div className="text-muted-foreground text-xs uppercase font-mono tracking-widest">
                Organization
              </div>
              <div className="mt-1 font-medium">Tekrem Innovation Solutions</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs uppercase font-mono tracking-widest">
                Currency
              </div>
              <div className="mt-1 font-medium">ZMW (K)</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs uppercase font-mono tracking-widest">
                VAT
              </div>
              <div className="mt-1 font-medium">16%</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
