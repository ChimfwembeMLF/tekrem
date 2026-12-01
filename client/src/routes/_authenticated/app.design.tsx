import { createFileRoute } from "@tanstack/react-router";
import { Palette, ClipboardCheck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataPage, StatusBadge, refName } from "@/components/erp/data-page";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/design")({
  head: () => ({
    meta: [
      { title: "Design Workflow — Tekrem" },
      {
        name: "description",
        content: "Design briefs and client artwork approvals in one workflow.",
      },
    ],
  }),
  component: DesignPage,
});

function DesignPage() {
  return (
    <Tabs defaultValue="briefs" className="space-y-6">
      <TabsList>
        <TabsTrigger value="briefs">
          <Palette className="mr-1 h-4 w-4" /> Briefs
        </TabsTrigger>
        <TabsTrigger value="approvals">
          <ClipboardCheck className="mr-1 h-4 w-4" /> Approvals
        </TabsTrigger>
      </TabsList>

      <TabsContent value="briefs">
        <DataPage
          resource="design-briefs"
          title="Design briefs"
          description="What the studio is being asked to create."
          icon={Palette}
          searchKeys={["title", "objective"]}
          columns={[
            {
              key: "title",
              label: "Brief",
              render: (r) => <span className="font-medium">{r.title}</span>,
            },
            {
              key: "projectId",
              label: "Project",
              render: (r, l) => refName(l, "projects", r.projectId, "name"),
            },
            {
              key: "clientId",
              label: "Client",
              render: (r, l) => refName(l, "clients", r.clientId, "name"),
            },
            { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
            { key: "dimensions", label: "Dimensions" },
            { key: "dueDate", label: "Due", align: "right", render: (r) => shortDate(r.dueDate) },
          ]}
          fields={[
            { name: "title", label: "Brief title", required: true },
            {
              name: "status",
              label: "Status",
              type: "select",
              options: ["todo", "in_progress", "blocked", "review", "done"],
            },
            { name: "projectId", label: "Project", ref: { resource: "projects", label: "name" } },
            { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" } },
            { name: "dimensions", label: "Dimensions" },
            { name: "colourProfile", label: "Colour profile" },
            { name: "dueDate", label: "Due date", type: "date" },
            { name: "objective", label: "Objective", type: "textarea", full: true },
            { name: "deliverables", label: "Deliverables", type: "textarea", full: true },
            { name: "brandGuidelines", label: "Brand guidelines", type: "textarea", full: true },
          ]}
          defaults={() => ({ status: "todo" })}
        />
      </TabsContent>

      <TabsContent value="approvals">
        <DataPage
          resource="approvals"
          title="Approvals"
          description="Artwork versions sent to clients for sign-off."
          icon={ClipboardCheck}
          searchKeys={["title", "feedback"]}
          columns={[
            {
              key: "title",
              label: "Item",
              render: (r) => <span className="font-medium">{r.title}</span>,
            },
            {
              key: "version",
              label: "Ver.",
              render: (r) => <span className="font-mono text-xs">v{r.version}</span>,
            },
            {
              key: "projectId",
              label: "Project",
              render: (r, l) => refName(l, "projects", r.projectId, "name"),
            },
            { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
            {
              key: "createdAt",
              label: "Requested",
              align: "right",
              render: (r) => shortDate(r.createdAt),
            },
          ]}
          fields={[
            { name: "title", label: "Item title", required: true },
            { name: "version", label: "Version", type: "number" },
            {
              name: "status",
              label: "Status",
              type: "select",
              options: ["pending", "approved", "changes_requested", "rejected"],
            },
            { name: "projectId", label: "Project", ref: { resource: "projects", label: "name" } },
            { name: "clientId", label: "Client", ref: { resource: "clients", label: "name" } },
            { name: "assetUrl", label: "Asset URL", full: true },
            { name: "feedback", label: "Client feedback", type: "textarea", full: true },
          ]}
          defaults={() => ({ status: "pending", version: 1 })}
        />
      </TabsContent>
    </Tabs>
  );
}
