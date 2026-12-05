import {
  createFileRoute,
  Link,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  FileText,
  LayoutDashboard,
  LifeBuoy,
  FolderKanban,
  LogOut,
  Receipt,
  User as UserIcon,
} from "lucide-react";
import mark from "@/assets/tekrem-mark.png";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/features/auth";

export const Route = createFileRoute("/_authenticated/portal")({
  head: () => ({
    meta: [
      { title: "Client portal — Tekrem Innovations" },
      {
        name: "description",
        content: "Your projects, invoices and support requests with Tekrem.",
      },
    ],
  }),
  component: PortalLayout,
});

const NAV = [
  { to: "/portal", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/portal/projects", label: "Projects", icon: FolderKanban, exact: false },
  { to: "/portal/quotes", label: "Quotes", icon: FileText, exact: false },
  { to: "/portal/invoices", label: "Invoices", icon: Receipt, exact: false },
  { to: "/portal/support", label: "Support", icon: LifeBuoy, exact: false },
  { to: "/portal/profile", label: "Account", icon: UserIcon, exact: false },
] as const;

function PortalLayout() {
  const navigate = useNavigate();
  const signOut = useSignOut();
  const path = useRouterState({ select: (r) => r.location.pathname });

  const activeIndex = NAV.findIndex((n) =>
    n.exact ? path === n.to : path.startsWith(n.to),
  );

  const handleSignOut = async () => {
    await signOut.mutateAsync();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 md:px-6">
          <img src={mark} alt="Tekrem" className="h-8 w-8 rounded-full" />
          <span className="text-sm font-bold tracking-wide">TEKREM CLIENT PORTAL</span>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>

        {/* Desktop tabs */}
        <nav className="mx-auto hidden max-w-5xl gap-1 px-4 pb-2 md:flex md:px-6">
          {NAV.map((n, i) => {
            const active = i === activeIndex;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-gradient text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 p-4 pb-28 md:p-6 md:pb-10">
        <Outlet />
      </main>

      {/* Mobile bottom nav with sliding highlight */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="relative mx-3 mb-3 flex items-stretch rounded-2xl border border-border/60 bg-card/85 shadow-glow backdrop-blur-xl">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-1.5 left-0 z-0 w-1/6 rounded-xl bg-brand-gradient shadow-md transition-[transform,opacity] duration-300 ease-out"
            style={{
              transform: `translateX(${activeIndex < 0 ? 0 : activeIndex * 100}%) scaleX(0.9)`,
              opacity: activeIndex < 0 ? 0 : 1,
            }}
          />
          {NAV.map((n, i) => {
            const active = i === activeIndex;
            return (
              <Link
                key={n.to}
                to={n.to}
                className="relative z-10 flex flex-1 flex-col items-center gap-1 py-2.5"
              >
                <n.icon
                  className={`h-5 w-5 transition-colors duration-200 ${
                    active ? "text-white" : "text-muted-foreground"
                  }`}
                />
                <span
                  className={`text-[10px] font-medium transition-colors duration-200 ${
                    active ? "text-white" : "text-muted-foreground"
                  }`}
                >
                  {n.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
