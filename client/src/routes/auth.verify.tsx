import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi, sessionStore } from "@/features/auth";
import { ApiError } from "@/lib/api-client";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import logo from "@/assets/tekrem-logo.png";

export const Route = createFileRoute("/auth/verify")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  head: () => ({ meta: [{ title: "Verify email — Tekrem ERP" }] }),
  component: VerifyPage,
});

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
      .catch((error: unknown) => {
        setStatus("error");
        if (error instanceof ApiError && error.statusCode === 400) {
          // Expected: invalid or expired token — offer a resend below.
        }
      });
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
    <div className="grid min-h-screen place-items-center bg-hero p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-elegant">
        <Link to="/" className="mb-6 inline-block">
          <img src={logo} alt="Tekrem Innovation Solutions" className="mx-auto h-10 w-auto" />
        </Link>

        {status === "verifying" ? (
          <div className="space-y-3">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <h1 className="text-lg font-semibold">Verifying your email…</h1>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-destructive/10">
              <XCircle className="h-7 w-7 text-destructive" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">This link didn't work</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                The verification link is invalid or has expired. Enter your email to get a new one.
              </p>
            </div>
            <form onSubmit={handleResend} className="space-y-3 text-left">
              <div className="space-y-2">
                <Label htmlFor="verify-email">Work email</Label>
                <Input
                  id="verify-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={resending}>
                {resending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Send a new link
              </Button>
            </form>
            <Button asChild variant="ghost" className="w-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
