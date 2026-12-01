import { createFileRoute } from "@tanstack/react-router";
import { HrWorkspace } from "@/components/erp/hr-workspace";
import { hrOverviewOptions } from "@/features/hr";

export const Route = createFileRoute("/_authenticated/app/hr")({
  head: () => ({
    meta: [
      { title: "Human resources — Tekrem" },
      {
        name: "description",
        content:
          "Employee onboarding, weekly timesheet approval, leave balances and reviewed payroll.",
      },
      { property: "og:title", content: "Human resources — Tekrem" },
      {
        property: "og:description",
        content: "People, 40-hour weeks, leave and payroll operations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(hrOverviewOptions),
  component: HrPage,
});

function HrPage() {
  return <HrWorkspace />;
}
