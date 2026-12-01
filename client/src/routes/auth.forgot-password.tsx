import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi, AuthShell } from "@/features/auth";
import { toast } from "sonner";
import { Loader2, MailCheck } from "lucide-react";

export const Route = createFileRoute("/auth/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password — Tekrem" }] }),
  component: ForgotPasswordPage,
});

const emailSchema = z.string().trim().email({ message: "Enter a valid email" }).max(255);
const labelCls = "text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    try {
      await authApi.forgotPassword(parsed.data);
    } finally {
      // Always show success — the response never reveals whether an account exists.
      setSent(true);
      setLoading(false);
    }
  };

  return (
    <AuthShell
      headline={
        <>
          Locked out? <span className="text-[#C4B1F9]">Let's get you back in.</span>
        </>
      }
      subcopy="Reset your password in a couple of taps and pick up right where you left off."
    >
      <div className="rounded-3xl border border-border bg-card p-8 shadow-elegant">
        {sent ? (
          <div className="space-y-6 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-secondary">
              <MailCheck className="h-8 w-8 text-primary-glow" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                Check your email
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                If an account exists for{" "}
                <span className="font-medium text-foreground">{email}</span>, we've sent a link to
                reset your password. It expires in 1 hour.
              </p>
            </div>
            <Button asChild variant="ghost" className="w-full rounded-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                Forgot your password?
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Enter your work email and we'll send you a link to set a new one.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className={labelCls}>
                  Work email
                </Label>
                <Input
                  id="email"
                  type="email"
                  className="h-12 rounded-xl border-border bg-background"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="h-12 w-full rounded-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send reset link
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
