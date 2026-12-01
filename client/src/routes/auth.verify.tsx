import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi, AuthShell, sessionStore } from "@/features/auth";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

export const Route = createFileRoute("/auth/verify")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  head: () => ({ meta: [{ title: "Verify email — Tekrem" }] }),
  component: VerifyPage,
});

const labelCls = "text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

function VerifyPage() {
  const navigate = useNavigate();
  const { token } = Route.useSearch();
  const [status, setStatus] = useState<"verifying" | "error">("verifying");
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setStatus("error");
      return;
    }
    authApi
      .verifyEmail(token)
      .then((response) => {
        sessionStore.signIn(response);
        navigate({ to: "/app", replace: true });
      })
      .catch(() => setStatus("error"));
  }, [token, navigate]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setResending(true);
    try {
      await authApi.resendVerification(email.trim());
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      headline={
        <>
          Almost there. <span className="text-[#C4B1F9]">Confirming your email.</span>
        </>
      }
      subcopy="One quick check and your Tekrem workspace is ready."
    >
      <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-elegant">
        {status === "verifying" ? (
          <div className="space-y-4 py-6">
            <Loader2 className="mx-auto h-9 w-9 animate-spin text-primary-glow" />
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">
              Verifying your email…
            </h1>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-destructive/10">
              <XCircle className="h-8 w-8 text-destructive" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                This link didn't work
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The verification link is invalid or has expired. Enter your email to get a new one.
              </p>
            </div>
            <form onSubmit={handleResend} className="space-y-3 text-left">
              <div className="space-y-2">
                <Label htmlFor="verify-email" className={labelCls}>
                  Work email
                </Label>
                <Input
                  id="verify-email"
                  type="email"
                  className="h-12 rounded-xl border-border bg-background"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="h-12 w-full rounded-full" disabled={resending}>
                {resending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Send a new link
              </Button>
            </form>
            <Button asChild variant="ghost" className="w-full rounded-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
