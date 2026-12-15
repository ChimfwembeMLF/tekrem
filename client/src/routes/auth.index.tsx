import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import {
  authApi,
  AuthShell,
  GoogleSignInButton,
  isTwoFactorChallenge,
  useGoogleSignIn,
  useSession,
  useSignIn,
  useSignUp,
  useVerifyTwoFactor,
  type TwoFactorChallenge,
} from "@/features/auth";
import { ApiError } from "@/lib/api-client";
import { toast } from "sonner";
import { Loader2, MailCheck, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/auth/")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Tekrem" },
      {
        name: "description",
        content: "Staff sign in to Tekrem, the operating system of Tekrem Innovation Solutions.",
      },
    ],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email({ message: "Enter a valid email" }).max(255);
const passwordSchema = z
  .string()
  .min(8, { message: "At least 8 characters" })
  .max(128, { message: "Too long" });

const labelCls = "text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";
const inputCls = "h-12 rounded-xl border-border bg-background";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function AuthPage() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const session = useSession();
  const signIn = useSignIn();
  const signUp = useSignUp();
  const googleSignIn = useGoogleSignIn();
  const verify2fa = useVerifyTwoFactor();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [challenge, setChallenge] = useState<TwoFactorChallenge | null>(null);
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  const target = redirect ?? "/app";
  const loading = signIn.isPending || signUp.isPending || googleSignIn.isPending;

  useEffect(() => {
    if (session.status === "signedIn") navigate({ to: target, replace: true });
  }, [session.status, target, navigate]);

  // Count the challenge code's lifetime down to zero.
  useEffect(() => {
    if (!challenge) return;
    setSecondsLeft(challenge.expiresInSeconds);
    const id = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [challenge]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z
      .object({ email: emailSchema, password: passwordSchema })
      .safeParse({ email, password });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    try {
      const result = await signIn.mutateAsync({ email: parsed.data.email, password });
      if (isTwoFactorChallenge(result)) {
        setCode("");
        setChallenge(result);
        return;
      }
      toast.success("Welcome back");
      navigate({ to: target, replace: true });
    } catch (error) {
      toast.error(errorMessage(error, "Could not sign in"));
    }
  };

  const handleVerify2fa = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!challenge) return;
    if (!/^\d{6}$/.test(code)) return toast.error("Enter the 6-digit code");
    try {
      await verify2fa.mutateAsync({ challengeToken: challenge.challengeToken, code });
      toast.success("Welcome back");
      navigate({ to: target, replace: true });
    } catch (error) {
      setCode("");
      toast.error(errorMessage(error, "That code was incorrect or expired"));
    }
  };

  const handleResend2fa = async () => {
    try {
      const result = await signIn.mutateAsync({ email, password });
      if (isTwoFactorChallenge(result)) {
        setCode("");
        setChallenge(result);
        toast.success("A new code has been sent");
      }
    } catch (error) {
      toast.error(errorMessage(error, "Could not resend the code"));
    }
  };

  const cancel2fa = () => {
    setChallenge(null);
    setCode("");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z
      .object({
        email: emailSchema,
        password: passwordSchema,
        fullName: z.string().trim().min(2).max(100),
      })
      .safeParse({ email, password, fullName });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    try {
      await signUp.mutateAsync({
        email: parsed.data.email,
        password,
        fullName: parsed.data.fullName,
      });
      setPendingEmail(parsed.data.email);
    } catch (error) {
      toast.error(errorMessage(error, "Could not create your account"));
    }
  };

  const handleGoogle = async (idToken: string) => {
    try {
      await googleSignIn.mutateAsync(idToken);
      navigate({ to: target, replace: true });
    } catch (error) {
      toast.error(errorMessage(error, "Google sign-in failed"));
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    setResending(true);
    try {
      await authApi.resendVerification(pendingEmail);
      toast.success("Verification email sent");
    } catch {
      toast.error("Could not resend the email");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell>
      <div className="rounded-3xl border border-border bg-card p-8 shadow-elegant">
        {challenge ? (
          <div className="space-y-6 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-secondary">
              <ShieldCheck className="h-8 w-8 text-primary-glow" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                Enter your code
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                We texted a 6-digit code to{" "}
                <span className="font-medium text-foreground">{challenge.phoneHint}</span>. Enter it
                to finish signing in.
              </p>
            </div>
            <form onSubmit={handleVerify2fa} className="space-y-4">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={code}
                  onChange={setCode}
                  onComplete={() => handleVerify2fa()}
                  disabled={verify2fa.isPending}
                  autoFocus
                >
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <p className="text-xs text-muted-foreground">
                {secondsLeft > 0
                  ? `Code expires in ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
                  : "Your code has expired — request a new one."}
              </p>
              <Button
                type="submit"
                className="h-12 w-full rounded-full"
                disabled={verify2fa.isPending || code.length !== 6}
              >
                {verify2fa.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Verify and sign in
              </Button>
            </form>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="h-12 rounded-full"
                onClick={handleResend2fa}
                disabled={signIn.isPending}
              >
                {signIn.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Resend code
              </Button>
              <Button variant="ghost" className="rounded-full" onClick={cancel2fa}>
                Back to sign in
              </Button>
            </div>
          </div>
        ) : pendingEmail ? (
          <div className="space-y-6 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-secondary">
              <MailCheck className="h-8 w-8 text-primary-glow" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                Check your email
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                We sent a verification link to{" "}
                <span className="font-medium text-foreground">{pendingEmail}</span>. Open it to
                activate your account, then sign in.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="h-12 rounded-full"
                onClick={handleResend}
                disabled={resending}
              >
                {resending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Resend email
              </Button>
              <Button
                variant="ghost"
                className="rounded-full"
                onClick={() => setPendingEmail(null)}
              >
                Back to sign in
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="font-display text-3xl font-semibold tracking-[-0.02em]">
                Welcome to Tekrem
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Sign in to your workspace or create an account.
              </p>
            </div>

            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid h-11 w-full grid-cols-2 rounded-full bg-muted p-1">
                <TabsTrigger value="signin" className="rounded-full data-[state=active]:shadow-sm">
                  Sign in
                </TabsTrigger>
                <TabsTrigger value="signup" className="rounded-full data-[state=active]:shadow-sm">
                  Create account
                </TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="mt-6 space-y-4">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className={labelCls}>
                      Work email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      className={inputCls}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password" className={labelCls}>
                      Password
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      className={inputCls}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="h-12 w-full rounded-full" disabled={loading}>
                    {signIn.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Sign in
                  </Button>
                </form>
                <p className="text-center text-sm">
                  <Link
                    to="/auth/forgot-password"
                    className="font-medium text-primary-glow hover:underline"
                  >
                    Forgot your password?
                  </Link>
                </p>
              </TabsContent>

              <TabsContent value="signup" className="mt-6 space-y-4">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className={labelCls}>
                      Full name
                    </Label>
                    <Input
                      id="name"
                      className={inputCls}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email2" className={labelCls}>
                      Work email
                    </Label>
                    <Input
                      id="email2"
                      type="email"
                      className={inputCls}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password2" className={labelCls}>
                      Password
                    </Label>
                    <Input
                      id="password2"
                      type="password"
                      className={inputCls}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                  </div>
                  <Button type="submit" className="h-12 w-full rounded-full" disabled={loading}>
                    {signUp.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create account
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-card px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  or continue with
                </span>
              </div>
            </div>

            <div className="flex justify-center">
              <GoogleSignInButton onCredential={handleGoogle} disabled={loading} />
            </div>
          </>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        By continuing you agree to Tekrem's{" "}
        <Link to="/terms" className="font-medium text-primary-glow hover:underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className="font-medium text-primary-glow hover:underline">
          Privacy Policy
        </Link>
        .
      </p>
    </AuthShell>
  );
}
