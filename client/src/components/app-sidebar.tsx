import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  FileText,
  Factory,
  Printer,
  Palette,
  Package,
  ShoppingCart,
  Wrench,
  Wallet,
  UserCog,
  BarChart3,
  FolderKanban,
  Bell,
  Settings,
  Building2,
  ShieldCheck,
  CheckSquare,
  Clock,
  LifeBuoy,
  Gauge,
  HardDrive,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import mark from "@/assets/tekrem-mark.png";

export type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
};

export const groups: {
  label: string;
  items: NavItem[];
}[] = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", url: "/app", icon: LayoutDashboard },
      { title: "Notifications", url: "/app/notifications", icon: Bell },
    ],
  },
  {
    label: "Sales & CRM",
    items: [
      { title: "Clients", url: "/app/clients", icon: Users },
      { title: "Quotations", url: "/app/quotations", icon: FileText },
    ],
  },
  {
    label: "Delivery",
    items: [
      { title: "Projects", url: "/app/projects", icon: FolderKanban },
      { title: "Tasks", url: "/app/tasks", icon: CheckSquare },
      { title: "Time tracking", url: "/app/time", icon: Clock },
      { title: "Workload", url: "/app/workload", icon: Gauge },
      { title: "Support tickets", url: "/app/support", icon: LifeBuoy },
      { title: "Assets & maintenance", url: "/app/assets", icon: HardDrive },
    ],
  },
  {
    label: "Production",
    items: [
      { title: "Design", url: "/app/design", icon: Palette },
      { title: "Production", url: "/app/production", icon: Factory },
      { title: "Printing", url: "/app/printing", icon: Printer },
      { title: "Machines", url: "/app/machines", icon: Wrench },
    ],
  },
  {
    label: "Supply chain",
    items: [
      { title: "Inventory", url: "/app/inventory", icon: Package },
      { title: "Procurement", url: "/app/procurement", icon: ShoppingCart },
      { title: "Suppliers", url: "/app/suppliers", icon: Building2 },
    ],
  },
  {
    label: "Back office",
    items: [
      { title: "Finance", url: "/app/finance", icon: Wallet },
      { title: "Bank balance", url: "/app/finance/bank", icon: Wallet },
      { title: "HR", url: "/app/hr", icon: Briefcase },
      { title: "Payroll setup", url: "/app/payroll-setup", icon: Settings },
      { title: "Reports", url: "/app/reports", icon: BarChart3 },
    ],
  },
  {
    label: "Admin",
    items: [
      { title: "Users", url: "/app/users", icon: UserCog },
      { title: "Roles", url: "/app/roles", icon: ShieldCheck },
      { title: "Settings", url: "/app/settings", icon: Settings },
    ],
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const currentPath = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (path: string) =>
    path === "/app" ? currentPath === "/app" : currentPath.startsWith(path);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 pt-4 pb-2">
        <Link
          to="/app"
          className="flex items-center gap-3 rounded-2xl bg-sidebar-accent/60 px-2 py-2"
        >
          <img src={mark} alt="Tekrem" className="h-9 w-9 shrink-0 rounded-xl bg-card p-1" />
          {!collapsed && (
            <div className="flex flex-col leading-tight">
              <span className="font-display text-lg font-bold uppercase tracking-wide text-sidebar-accent-foreground">
                Tekrem
              </span>
              <span className="text-[10px] uppercase tracking-widest text-sidebar-foreground/60">
                Innovation Solutions
              </span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 pb-4">
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            {!collapsed && (
              <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                {g.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild={!item.disabled}
                        isActive={isActive(item.url)}
                        tooltip={item.title}
                        className={`h-9 rounded-full px-3 text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground ${item.disabled ? "cursor-not-allowed opacity-40" : ""}`}
                      >
                        {item.disabled ? (
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {!collapsed && (
                              <>
                                <span className="flex-1">{item.title}</span>
                                <span className="rounded bg-muted px-1 font-mono text-[9px] uppercase text-muted-foreground">
                                  soon
                                </span>
                              </>
                            )}
                          </div>
                        ) : (
                          <Link to={item.url}>
                            <Icon className="h-4 w-4" />
                            {!collapsed && <span>{item.title}</span>}
                          </Link>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
