import { createFileRoute } from "@tanstack/react-router";
import { Wrench, Monitor } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/machines")({
  head: () => ({
    meta: [
      { title: "Machines — Tekrem" },
      {
        name: "description",
        content: "Press and finishing equipment, service dates and workstations.",
      },
    ],
  }),
  component: MachinesPage,
});

function MachinesPage() {
  return (
    <Tabs defaultValue="machines" className="space-y-6">
      <TabsList>
        <TabsTrigger value="machines">
          <Wrench className="mr-1 h-4 w-4" /> Machines
        </TabsTrigger>
        <TabsTrigger value="workstations">
          <Monitor className="mr-1 h-4 w-4" /> Workstations
        </TabsTrigger>
      </TabsList>

      <TabsContent value="machines">
        <DataPage
          resource="machines"
          title="Machines"
          description="Presses, cutters and finishing equipment."
          icon={Wrench}
          searchKeys={["name", "model", "machineType"]}
          columns={[
            {
              key: "name",
              label: "Machine",
              render: (r) => <span className="font-medium">{r.name}</span>,
            },
            { key: "model", label: "Model" },
            { key: "machineType", label: "Type" },
            { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
            { key: "location", label: "Location" },
            {
              key: "nextServiceDate",
              label: "Next service",
              align: "right",
              render: (r) => shortDate(r.nextServiceDate),
            },
          ]}
          fields={[
            { name: "name", label: "Machine name", required: true },
            { name: "model", label: "Model" },
            { name: "machineType", label: "Type" },
            {
              name: "status",
              label: "Status",
              type: "select",
              options: ["idle", "running", "maintenance", "offline"],
            },
            { name: "location", label: "Location" },
            { name: "capacityPerHour", label: "Capacity / hour", type: "number" },
            { name: "lastServiceDate", label: "Last service", type: "date" },
            { name: "nextServiceDate", label: "Next service", type: "date" },
            { name: "notes", label: "Notes", type: "textarea", full: true },
          ]}
          defaults={() => ({ status: "idle" })}
        />
      </TabsContent>

      <TabsContent value="workstations">
        <DataPage
          resource="workstations"
          title="Workstations"
          description="Production stages and the equipment behind them."
          icon={Monitor}
          searchKeys={["name", "stage"]}
          columns={[
            {
              key: "name",
              label: "Workstation",
              render: (r) => <span className="font-medium">{r.name}</span>,
            },
            { key: "stage", label: "Stage", render: (r) => <StatusBadge value={r.stage} /> },
            {
              key: "machineId",
              label: "Machine",
              render: (r, l) => refName(l, "machines", r.machineId, "name"),
            },
            {
              key: "active",
              label: "Active",
              align: "right",
              render: (r) => (r.active ? "Yes" : "No"),
            },
          ]}
          fields={[
            { name: "name", label: "Workstation name", required: true },
            {
              name: "stage",
              label: "Stage",
              type: "select",
              options: ["prepress", "printing", "finishing", "quality_check", "dispatch"],
            },
            { name: "machineId", label: "Machine", ref: { resource: "machines", label: "name" } },
            { name: "active", label: "Active", type: "switch" },
          ]}
          defaults={() => ({ stage: "prepress", active: true })}
        />
      </TabsContent>
    </Tabs>
  );
}
