import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { HardDrive, CalendarClock, ArrowUpRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataPage, refName } from "@/components/erp/data-page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/assets/")({
  head: () => ({
    meta: [
      { title: "Assets & maintenance — Tekrem" },
      {
        name: "description",
        content: "Client and Tekrem-owned equipment, warranties and recurring maintenance.",
      },
    ],
  }),
  component: AssetsPage,
});

const today = () => new Date().toISOString().slice(0, 10);

type Scope = "all" | "client" | "tekrem";

function AssetsPage() {
  const [scope, setScope] = useState<Scope>("all");

  return (
    <Tabs defaultValue="assets">
      <TabsList>
        <TabsTrigger value="assets">Assets</TabsTrigger>
        <TabsTrigger value="maint">Maintenance schedule</TabsTrigger>
      </TabsList>
      <TabsContent value="assets" className="mt-4">
        <DataPage
          resource="client-assets"
          title="Assets"
          description="Equipment, warranties and licences — your clients' and Tekrem's own."
          icon={HardDrive}
          searchKeys={["name", "serialNumber", "assetType", "location"]}
          filter={(r) => (scope === "all" ? true : scope === "tekrem" ? !!r.internal : !r.internal)}
          defaults={() => ({ internal: scope === "tekrem" })}
          headerExtra={
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              value={scope}
              onValueChange={(v) => v && setScope(v as Scope)}
              className="shrink-0"
            >
              <ToggleGroupItem value="all" className="px-3 text-xs">
                All
              </ToggleGroupItem>
              <ToggleGroupItem value="client" className="px-3 text-xs">
                Client
              </ToggleGroupItem>
              <ToggleGroupItem value="tekrem" className="px-3 text-xs">
                Tekrem
              </ToggleGroupItem>
            </ToggleGroup>
          }
          columns={[
            {
              key: "name",
              label: "Asset",
              render: (r) => <span className="font-medium">{r.name}</span>,
            },
            {
              key: "assetType",
              label: "Type",
              render: (r) => <span className="capitalize">{r.assetType ?? "—"}</span>,
            },
            {
              key: "owner",
              label: "Owner",
              render: (r, l) =>
                r.internal ? (
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    <Building2 className="h-3.5 w-3.5" />
                    Tekrem
                  </span>
                ) : (
                  refName(l, "clients", r.clientId, "name")
                ),
            },
            {
              key: "serialNumber",
              label: "Serial",
              render: (r) => <span className="font-mono text-xs">{r.serialNumber ?? "—"}</span>,
            },
            { key: "location", label: "Location" },
            {
              key: "warrantyUntil",
              label: "Warranty",
              render: (r) => (
                <span
                  className={r.warrantyUntil && r.warrantyUntil < today() ? "text-destructive" : ""}
                >
                  {shortDate(r.warrantyUntil)}
                </span>
              ),
            },
          ]}
          fields={[
            { name: "name", label: "Asset name", required: true, section: "Asset" },
            {
              name: "assetType",
              label: "Type",
              type: "select",
              options: [
                "server",
                "laptop",
                "desktop",
                "network",
                "printer",
                "software_licence",
                "cloud_service",
                "other",
              ],
              section: "Asset",
            },
            {
              name: "internal",
              label: "Tekrem-owned (internal)",
              type: "switch",
              hint: "Turn on for Tekrem's own equipment; leave the client blank.",
              section: "Asset",
            },
            {
              name: "clientId",
              label: "Client",
              ref: { resource: "clients", label: "name" },
              hint: "Only for client-owned assets.",
              section: "Asset",
            },
            { name: "serialNumber", label: "Serial / licence key", section: "Identification" },
            { name: "location", label: "Location", section: "Identification" },
            { name: "purchaseDate", label: "Purchase date", type: "date", section: "Warranty" },
            { name: "warrantyUntil", label: "Warranty until", type: "date", section: "Warranty" },
            { name: "notes", label: "Notes", type: "textarea", full: true, section: "Notes" },
          ]}
          actions={(row) => (
            <Button asChild size="icon" variant="ghost" className="h-8 w-8">
              <Link to="/app/assets/$id" params={{ id: row.id }}>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        />
      </TabsContent>
      <TabsContent value="maint" className="mt-4">
        <DataPage
          resource="maintenance-schedules"
          title="Maintenance schedule"
          description="Recurring checks, backups, patching and service visits."
          icon={CalendarClock}
          orderBy={{ column: "nextDue", ascending: true }}
          searchKeys={["title", "frequency"]}
          columns={[
            {
              key: "title",
              label: "Task",
              render: (r) => <span className="font-medium">{r.title}</span>,
            },
            {
              key: "clientId",
              label: "Client",
              render: (r, l) => refName(l, "clients", r.clientId, "name"),
            },
            {
              key: "assetId",
              label: "Asset",
              render: (r, l) => refName(l, "client-assets", r.assetId, "name"),
            },
            {
              key: "frequency",
              label: "Every",
              render: (r) => <span className="capitalize">{r.frequency}</span>,
            },
            {
              key: "nextDue",
              label: "Next due",
              render: (r) => (
                <span
                  className={
                    r.nextDue && r.nextDue < today() ? "font-semibold text-destructive" : ""
                  }
                >
                  {shortDate(r.nextDue)}
                </span>
              ),
            },
            { key: "lastDone", label: "Last done", render: (r) => shortDate(r.lastDone) },
            { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "Paused") },
          ]}
          fields={[
            { name: "title", label: "Task", required: true },
            { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" } },
            { name: "assetId", label: "Asset", ref: { resource: "client-assets", label: "name" } },
            {
              name: "frequency",
              label: "Frequency",
              type: "select",
              options: ["weekly", "monthly", "quarterly", "yearly"],
            },
            { name: "nextDue", label: "Next due", type: "date" },
            { name: "lastDone", label: "Last done", type: "date" },
            { name: "active", label: "Active", type: "switch" },
            { name: "notes", label: "Notes", type: "textarea", full: true },
          ]}
          defaults={() => ({ frequency: "monthly" })}
        />
      </TabsContent>
    </Tabs>
  );
}
