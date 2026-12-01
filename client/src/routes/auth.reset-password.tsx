import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi, AuthShell } from "@/features/auth";
import { ApiError } from "@/lib/api-client";
import { toast } from "sonner";
import { Loader2, XCircle } from "lucide-react";

export const Route = createFileRoute("/auth/reset-password")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  head: () => ({ meta: [{ title: "Set a new password — Tekrem" }] }),
  component: ResetPasswordPage,
});

const passwordSchema = z
  .string()
  .min(8, { message: "At least 8 characters" })
  .max(128, { message: "Too long" });
const labelCls = "text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";
const inputCls = "h-12 rounded-xl border-border bg-background";

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    if (password !== confirm) return toast.error("Passwords do not match");
    if (!token) return;
    setLoading(true);
    try {
      await authApi.resetPassword(token, parsed.data);
      toast.success("Password updated — sign in with your new password");
      navigate({ to: "/auth", replace: true });
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Could not reset your password",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      headline={
        <>
          A fresh start. <span className="text-[#C4B1F9]">Choose a new password.</span>
        </>
      }
      subcopy="For your security, setting a new password signs you out of all other sessions."
    >
      <div className="rounded-3xl border border-border bg-card p-8 shadow-elegant">
        {!token ? (
          <div className="space-y-6 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-destructive/10">
              <XCircle className="h-8 w-8 text-destructive" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                This link is incomplete
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                The reset link is missing its token. Request a new one.
              </p>
            </div>
            <Button asChild className="h-12 w-full rounded-full">
              <Link to="/auth/forgot-password">Request a new link</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                Set a new password
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Choose a new password for your Tekrem account.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password" className={labelCls}>
                  New password
                </Label>
                <Input
                  id="password"
                  type="password"
                  className={inputCls}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">At least 8 characters.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm" className={labelCls}>
                  Confirm password
                </Label>
                <Input
                  id="confirm"
                  type="password"
                  className={inputCls}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="h-12 w-full rounded-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update password
              </Button>
            </form>
            <Button asChild variant="ghost" className="mt-2 w-full rounded-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </>
        )}
      </div>
    </AuthShell>
  );
}
