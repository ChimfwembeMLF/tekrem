import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireAuth } from "@/features/auth";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    return requireAuth({ href: location.href });
  },
  component: () => <Outlet />,
});
