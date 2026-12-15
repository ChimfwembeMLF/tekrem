import {
  createFileRoute,
  redirect,
  Link,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { Button } from "@/components/ui/button";
import mark from "@/assets/tekrem-mark.png";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { isStaff, useSession, useSignOut } from "@/features/auth";
import { useUnreadCount } from "@/features/notifications";
import { useOrganization } from "@/features/organization";
import { setDefaultCurrency } from "@/lib/erp";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, LogOut, User as UserIcon, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app")({
  beforeLoad: ({ context }) => {
    // Only staff (any role other than customer) get the back-office app; everyone else —
    // customers and brand-new self-registered accounts with no role yet — go to the portal.
    if (!isStaff(context.user)) throw redirect({ to: "/portal" });
  },
  component: AppLayout,
});

function AppLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useSession();
  const signOut = useSignOut();
  const email = user?.email ?? "";
  const fullName = user?.fullName ?? "";
  const roles = user?.roles ?? [];
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  // Live updates arrive via the SSE stream (US5); for now poll the unread count periodically.
  const notifications = useUnreadCount();
  const unread = notifications.data?.count ?? 0;

  // Drive the app-wide currency from organization settings.
  const organization = useOrganization();
  useEffect(() => {
    setDefaultCurrency(organization.data?.currency);
  }, [organization.data?.currency]);

  const handleSignOut = async () => {
    await qc.cancelQueries();
    await signOut.mutateAsync();
    toast.success("Signed out");
    navigate({ to: "/auth", replace: true });
  };

  const initials =
    (fullName || email)
      .split(/\s|@/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "T";

  const crumbs = pathname.split("/").filter(Boolean);

  return (
    <SidebarProvider defaultOpen>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/70 bg-card/90 px-4 backdrop-blur md:px-6">
            <SidebarTrigger className="hidden rounded-full md:flex" />
            <Link to="/app" className="flex items-center gap-2 md:hidden">
              <img src={mark} alt="Tekrem" className="h-8 w-8 rounded-lg" />
            </Link>
            <div className="hidden items-center gap-1.5 text-sm text-muted-foreground md:flex">
              {crumbs.map((c, i) => (
                <span key={i} className="flex items-center gap-1">
                  <span
                    className={
                      i === crumbs.length - 1
                        ? "font-semibold capitalize text-foreground"
                        : "capitalize"
                    }
                  >
                    {c === "app" ? "Home" : c.replace(/-/g, " ")}
                  </span>
                  {i < crumbs.length - 1 && <span>/</span>}
                </span>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="relative hidden md:block">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search jobs, clients…"
                  className="h-10 w-72 rounded-full border-transparent bg-muted pl-9"
                />
              </div>
              <Button asChild size="icon" variant="outline" className="relative h-10 w-10 rounded-full">
                <Link to="/app/notifications">
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 font-mono text-[9px] text-primary-foreground">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="h-10 gap-2 rounded-full pl-1 pr-3">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="bg-brand-gradient text-primary-foreground text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden text-sm md:block">
                      {fullName || email.split("@")[0]}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="text-sm font-medium">{fullName || "Team member"}</div>
                    <div className="text-xs text-muted-foreground">{email}</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {roles.length === 0 ? (
                        <Badge variant="outline" className="text-[10px]">
                          No role
                        </Badge>
                      ) : (
                        roles.map((r) => (
                          <Badge key={r} className="text-[10px]">
                            {r.replace(/_/g, " ")}
                          </Badge>
                        ))
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/app/settings">
                      <UserIcon className="mr-2 h-4 w-4" />
                      Profile & settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 overflow-x-hidden p-4 pb-24 md:p-8 md:pb-8">
            <Outlet />
          </main>
        </div>
        <MobileNav />
      </div>
    </SidebarProvider>
  );
}
