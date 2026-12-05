import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PortalLoader } from "@/components/erp/portal-kit";
import { authApi, GoogleSignInButton, useSignOut } from "@/features/auth";
import { portalClientQuery } from "@/features/portal";
import { ApiError } from "@/lib/api-client";
import { humanize } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/profile")({
  component: PortalProfile,
});

const errMsg = (e: unknown, fallback: string) =>
  e instanceof ApiError ? e.message : fallback;

function PortalProfile() {
  const meQuery = useQuery({ queryKey: ["me"], queryFn: authApi.me });

  if (meQuery.isLoading) return <PortalLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Account</h1>
        <p className="text-sm text-muted-foreground">Your details, company and security.</p>
      </div>
      <ProfileCard />
      <CompanyCard />
      <SecurityCard />
    </div>
  );
}

function initialsOf(name: string, email: string) {
  return (
    (name || email)
      .split(/\s|@/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "T"
  );
}

function ProfileCard() {
  const qc = useQueryClient();
  const meQuery = useQuery({ queryKey: ["me"], queryFn: authApi.me });
  const me = meQuery.data;

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("");

  useEffect(() => {
    if (me) {
      setFullName(me.fullName ?? "");
      setPhone(me.phone ?? "");
      setJobTitle(me.jobTitle ?? "");
    }
  }, [me]);

  const save = useMutation({
    mutationFn: () =>
      authApi.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        jobTitle: jobTitle.trim() || null,
      }),
    onSuccess: (updated) => {
      toast.success("Profile updated");
      qc.setQueryData(["me"], updated);
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(errMsg(e, "Could not update your profile")),
  });

  if (!me) return null;

  const dirty =
    fullName.trim() !== (me.fullName ?? "") ||
    phone.trim() !== (me.phone ?? "") ||
    jobTitle.trim() !== (me.jobTitle ?? "");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Profile</CardTitle>
        <CardDescription>How you appear to the Tekrem team.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-brand-gradient text-lg text-primary-foreground">
              {initialsOf(me.fullName ?? "", me.email)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium">{me.fullName || me.email}</p>
            <p className="truncate text-sm text-muted-foreground">{me.email}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {(me.roles ?? []).map((r) => (
                <Badge key={r} variant="outline" className="text-[10px]">
                  {humanize(r)}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (fullName.trim().length < 2) return toast.error("Enter your name");
            save.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="jobTitle">Job title</Label>
              <Input id="jobTitle" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={!dirty || save.isPending}>
              {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
            <Label className="text-sm text-muted-foreground">
              Email is managed by Tekrem and can't be changed here.
            </Label>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function CompanyCard() {
  const clients = useQuery(portalClientQuery);
  const client = clients.data?.data?.[0] ?? null;
  if (!client) return null;

  const rows: Array<[string, string | null]> = [
    ["Company", client.name],
    ["Email", client.email],
    ["Phone", client.phone],
    ["Industry", client.industry ? humanize(client.industry) : null],
    ["Address", client.address],
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Company</CardTitle>
        <CardDescription>
          Your account details on file. Contact us to update these.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="divide-y divide-border/60">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-4 py-2.5">
              <dt className="text-sm text-muted-foreground">{k}</dt>
              <dd className="max-w-[60%] text-right text-sm font-medium">{v || "—"}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function SecurityCard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const signOut = useSignOut();
  const meQuery = useQuery({ queryKey: ["me"], queryFn: authApi.me });

  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const change = useMutation({
    mutationFn: () =>
      authApi.changePassword({ currentPassword: cur || undefined, newPassword: next }),
    onSuccess: () => {
      toast.success("Password changed");
      setCur("");
      setNext("");
      setConfirm("");
    },
    onError: (e) => toast.error(errMsg(e, "Could not change password")),
  });

  const sessions = useQuery({ queryKey: ["auth-sessions"], queryFn: authApi.listSessions });

  const revokeAll = useMutation({
    mutationFn: () => authApi.revokeAllSessions(),
    onSuccess: async () => {
      toast.success("Signed out of all devices");
      await signOut.mutateAsync().catch(() => {});
      navigate({ to: "/auth", replace: true });
    },
    onError: (e) => toast.error(errMsg(e, "Could not sign out everywhere")),
  });

  const linkGoogle = useMutation({
    mutationFn: (idToken: string) => authApi.linkGoogle(idToken),
    onSuccess: () => {
      toast.success("Google linked");
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(errMsg(e, "Could not link Google")),
  });

  const unlinkGoogle = useMutation({
    mutationFn: () => authApi.unlinkGoogle(),
    onSuccess: () => {
      toast.success("Google unlinked");
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(errMsg(e, "Could not unlink Google")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return toast.error("New password must be at least 8 characters");
    if (next !== confirm) return toast.error("New passwords do not match");
    change.mutate();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display">Security</CardTitle>
        <CardDescription>Password and the devices signed in to your account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="cur">Current password</Label>
              <Input
                id="cur"
                type="password"
                autoComplete="current-password"
                value={cur}
                onChange={(e) => setCur(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="np">New password</Label>
              <Input
                id="np"
                type="password"
                autoComplete="new-password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cp">Confirm new password</Label>
              <Input
                id="cp"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" disabled={change.isPending}>
            {change.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Change password
          </Button>
        </form>

        <div className="space-y-3 border-t pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">Signed-in devices</p>
              <p className="text-sm text-muted-foreground">
                Sessions currently able to access your account.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => revokeAll.mutate()}
              disabled={revokeAll.isPending}
            >
              {revokeAll.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign out everywhere
            </Button>
          </div>
          {sessions.isLoading ? (
            <p className="py-3 text-sm text-muted-foreground">Loading sessions…</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {(sessions.data ?? []).map((s) => (
                <li key={s.id} className="py-3">
                  <p className="truncate text-sm font-medium">{s.userAgent ?? "Unknown device"}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.ip ?? "unknown IP"} · last active{" "}
                    {new Date(s.lastUsedAt).toLocaleString()}
                  </p>
                </li>
              ))}
              {sessions.data?.length === 0 && (
                <li className="py-3 text-sm text-muted-foreground">No active sessions.</li>
              )}
            </ul>
          )}
        </div>

        <div className="space-y-3 border-t pt-6">
          <p className="font-medium">Google sign-in</p>
          {meQuery.data?.googleLinked ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Your account is linked to Google.</p>
              <Button
                variant="outline"
                size="sm"
                disabled={unlinkGoogle.isPending}
                onClick={() => unlinkGoogle.mutate()}
              >
                Unlink Google
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Link your Google account to sign in with one tap.
              </p>
              <GoogleSignInButton
                onCredential={(idToken) => linkGoogle.mutate(idToken)}
                disabled={linkGoogle.isPending}
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
