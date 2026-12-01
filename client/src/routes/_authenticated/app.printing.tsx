import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { DataPage, refName } from "@/components/erp/data-page";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/printing")({
  head: () => ({
    meta: [
      { title: "Print Runs — Tekrem" },
      { name: "description", content: "Press runs, sheet counts and waste tracking." },
    ],
  }),
  component: PrintingPage,
});

function PrintingPage() {
  return (
    <DataPage
      resource="print-runs"
      title="Print runs"
      description="Sheets planned, printed and wasted per press run."
      icon={Printer}
      searchKeys={["notes"]}
      columns={[
        {
          key: "productionJobId",
          label: "Job",
          render: (r, l) => (
            <span className="font-mono text-xs">
              {refName(l, "production-jobs", r.productionJobId, "jobNumber")}
            </span>
          ),
        },
        {
          key: "machineId",
          label: "Machine",
          render: (r, l) => refName(l, "machines", r.machineId, "name"),
        },
        { key: "sheetsPlanned", label: "Planned", align: "right" },
        { key: "sheetsPrinted", label: "Printed", align: "right" },
        {
          key: "wasteSheets",
          label: "Waste",
          align: "right",
          render: (r) => (
            <span className={r.wasteSheets > 0 ? "text-amber-400" : ""}>{r.wasteSheets ?? 0}</span>
          ),
        },
        {
          key: "startedAt",
          label: "Started",
          align: "right",
          render: (r) => shortDate(r.startedAt),
        },
      ]}
      fields={[
        {
          name: "productionJobId",
          label: "Production job",
          ref: { resource: "production-jobs", label: "jobNumber" },
        },
        { name: "machineId", label: "Machine", ref: { resource: "machines", label: "name" } },
        { name: "sheetsPlanned", label: "Sheets planned", type: "number" },
        { name: "sheetsPrinted", label: "Sheets printed", type: "number" },
        { name: "wasteSheets", label: "Waste sheets", type: "number" },
        { name: "startedAt", label: "Started", type: "date" },
        { name: "endedAt", label: "Ended", type: "date" },
        { name: "notes", label: "Notes", type: "textarea", full: true },
      ]}
      defaults={() => ({ sheetsPlanned: 0, sheetsPrinted: 0, wasteSheets: 0 })}
      emptyLabel="No print runs logged yet."
    />
  );
}
