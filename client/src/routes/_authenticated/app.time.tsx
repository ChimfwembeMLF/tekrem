import { createFileRoute } from "@tanstack/react-router";
import { HrWorkspace } from "@/components/erp/hr-workspace";
import { hrOverviewOptions } from "@/features/hr";

export const Route = createFileRoute("/_authenticated/app/time")({
  head: () => ({
    meta: [
      { title: "Time tracking — Tekrem" },
      {
        name: "description",
        content: "Log billable and non-billable hours against projects and tasks.",
      },
      { property: "og:title", content: "Weekly timesheets — Tekrem" },
      {
        property: "og:description",
        content: "Log, submit and approve staff time against the 40-hour week.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TimePage,
  loader: ({ context }) => context.queryClient.ensureQueryData(hrOverviewOptions),
});

function TimePage() {
  return <HrWorkspace timeOnly />;
}
