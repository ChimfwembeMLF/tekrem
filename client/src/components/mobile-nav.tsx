import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, FolderKanban, Users, CheckSquare, Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { groups, type NavItem } from "@/components/app-sidebar";

const primary: NavItem[] = [
  { title: "Home", url: "/app", icon: LayoutDashboard },
  { title: "Projects", url: "/app/projects", icon: FolderKanban },
  { title: "Clients", url: "/app/clients", icon: Users },
  { title: "Tasks", url: "/app/tasks", icon: CheckSquare },
];

/**
 * Mobile-only navigation: a fixed bottom tab bar with the primary destinations plus a
 * "More" button that opens a full menu sheet. Replaces the sidebar on small screens.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (url: string) =>
    url === "/app" ? path === "/app" : path.startsWith(url);

  // Index of the active primary tab (−1 when the route isn't one of them → highlight hidden).
  const activeIndex = primary.findIndex((i) => isActive(i.url));
  const iconCls = (active: boolean) =>
    `h-5 w-5 transition-colors duration-200 ${active ? "text-white" : "text-muted-foreground"}`;
  const labelCls = (active: boolean) =>
    `text-[10px] font-medium transition-colors duration-200 ${
      active ? "text-white" : "text-muted-foreground"
    }`;

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="relative mx-3 mb-3 flex items-stretch rounded-2xl border border-border/60 bg-card/85 shadow-glow backdrop-blur-xl">
          {/* Sliding highlight: one gradient pill that animates to the active slot (5 equal slots). */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-1.5 left-0 z-0 w-1/5 rounded-xl bg-brand-gradient shadow-md transition-[transform,opacity] duration-300 ease-out"
            style={{
              transform: `translateX(${activeIndex < 0 ? 0 : activeIndex * 100}%) scaleX(0.88)`,
              opacity: activeIndex < 0 ? 0 : 1,
            }}
          />
          {primary.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <Link
                key={item.url}
                to={item.url}
                className="relative z-10 flex flex-1 flex-col items-center gap-1 py-2.5"
              >
                <item.icon className={iconCls(active)} />
                <span className={labelCls(active)}>{item.title}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative z-10 flex flex-1 flex-col items-center gap-1 py-2.5"
          >
            <Menu className="h-5 w-5 text-muted-foreground" />
            <span className="text-[10px] font-medium text-muted-foreground">More</span>
          </button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl">
          <SheetHeader className="text-left">
            <SheetTitle className="font-display">Menu</SheetTitle>
            <SheetDescription className="sr-only">All navigation destinations</SheetDescription>
          </SheetHeader>
          <div className="mt-2 space-y-6 pb-6">
            {groups.map((g) => (
              <div key={g.label}>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {g.label}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {g.items.map((item) => {
                    const active = isActive(item.url);
                    if (item.disabled)
                      return (
                        <div
                          key={item.title}
                          className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-muted/40 p-3 text-center text-xs text-muted-foreground opacity-50"
                        >
                          <item.icon className="h-5 w-5" />
                          {item.title}
                        </div>
                      );
                    return (
                      <Link
                        key={item.url}
                        to={item.url}
                        onClick={() => setOpen(false)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs transition-colors ${
                          active
                            ? "border-primary/30 bg-primary/10 font-semibold text-primary"
                            : "border-border hover:bg-muted"
                        }`}
                      >
                        <item.icon className="h-5 w-5" />
                        {item.title}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
