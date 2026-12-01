import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { DataPage, StatusBadge } from "@/components/erp/data-page";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/clients")({
  head: () => ({
    meta: [
      { title: "Clients — Tekrem" },
      { name: "description", content: "Manage client accounts, contacts and account managers." },
    ],
  }),
  component: ClientsPage,
});

function ClientsPage() {
  return (
    <DataPage
      resource="clients"
      title="Clients"
      description="Every account Tekrem works with. Use the globe to give a client their own portal login — clients who sign up with the email on file are linked automatically."
      icon={Users}
      searchKeys={["name", "company", "email", "city"]}
      columns={[
        {
          key: "name",
          label: "Client",
          render: (r) => <span className="font-medium">{r.name}</span>,
        },
        { key: "company", label: "Company" },
        {
          key: "email",
          label: "Email",
          render: (r) => <span className="font-mono text-xs">{r.email ?? "—"}</span>,
        },
        { key: "phone", label: "Phone" },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
        {
          key: "portalUserId",
          label: "Portal",
          render: (r) =>
            r.portalUserId ? (
              <span className="text-xs font-medium text-primary">Active</span>
            ) : (
              <span className="text-xs text-muted-foreground">—</span>
            ),
        },
        { key: "createdAt", label: "Added", align: "right", render: (r) => shortDate(r.createdAt) },
      ]}
      fields={[
        { name: "name", label: "Contact name", required: true },
        { name: "company", label: "Company" },
        { name: "email", label: "Email", type: "email" },
        { name: "phone", label: "Phone" },
        { name: "industry", label: "Industry" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["prospect", "active", "inactive", "archived"],
        },
        { name: "city", label: "City" },
        { name: "country", label: "Country" },
        { name: "address", label: "Address", type: "textarea", full: true },
        { name: "notes", label: "Notes", type: "textarea", full: true },
      ]}
      defaults={() => ({ status: "prospect", country: "Zambia" })}
    />
  );
}
