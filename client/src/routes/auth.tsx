import { createFileRoute, Outlet } from "@tanstack/react-router";

/**
 * Layout for the public auth pages (`/auth`, `/auth/verify`, `/auth/forgot-password`,
 * `/auth/reset-password`). It only renders the matched child route via <Outlet/>; the
 * sign-in page lives in auth.index.tsx so the child routes aren't masked by it.
 */
export const Route = createFileRoute("/auth")({
  component: () => <Outlet />,
});
