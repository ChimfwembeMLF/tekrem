import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import mark from "@/assets/tekrem-mark.png";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSignOut } from "@/features/auth";

export const Route = createFileRoute("/_authenticated/portal")({
  head: () => ({
    meta: [
      { title: "Client portal — Tekrem Innovations" },
      {
        name: "description",
        content: "Your projects, invoices and support requests with Tekrem.",
      },
      { property: "og:title", content: "Client portal — Tekrem Innovations" },
      {
        property: "og:description",
        content: "Your projects, invoices and support requests with Tekrem.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PortalShell,
});

/**
 * Placeholder client portal. The former Supabase-backed portal (projects, invoices and support
 * tickets read straight from Supabase) was removed with Supabase; it will return once the NestJS
 * API exposes customer-portal endpoints.
 */
function PortalShell() {
  const navigate = useNavigate();
  const signOut = useSignOut();
  const handleSignOut = async () => {
    await signOut.mutateAsync();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border/60 bg-background/80 px-6 backdrop-blur">
        <img src={mark} alt="Tekrem" className="h-8 w-8 rounded-full" />
        <span className="text-sm font-bold tracking-wide">TEKREM CLIENT PORTAL</span>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={handleSignOut}>
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </Button>
      </header>
      <main className="mx-auto max-w-2xl p-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Your portal is being upgraded</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              We're moving the client portal onto Tekrem's new platform. Your projects, invoices
              and support requests will be back here shortly.
            </p>
            <p>
              In the meantime, your Tekrem account manager can help with anything you need —
              thank you for your patience.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
