import { createFileRoute, Link } from "@tanstack/react-router";
import { Wrench, Monitor, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/machines/")({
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
            { name: "name", label: "Machine name", required: true, section: "Machine" },
            { name: "model", label: "Model", section: "Machine" },
            { name: "machineType", label: "Type", section: "Machine" },
            {
              name: "status",
              label: "Status",
              type: "select",
              options: ["idle", "running", "maintenance", "offline"],
              section: "Machine",
            },
            { name: "location", label: "Location", section: "Machine" },
            { name: "capacityPerHour", label: "Capacity / hour", type: "number", section: "Service" },
            { name: "lastServiceDate", label: "Last service", type: "date", section: "Service" },
            { name: "nextServiceDate", label: "Next service", type: "date", section: "Service" },
            { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
          ]}
          defaults={() => ({ status: "idle" })}
          actions={(row) => (
            <Button asChild size="icon" variant="ghost" className="h-8 w-8">
              <Link to="/app/machines/$id" params={{ id: row.id }}>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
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
