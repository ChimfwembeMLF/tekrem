import { createFileRoute } from "@tanstack/react-router";
import { Users, Globe } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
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

// Portal linking still goes through the Supabase RPC; it is replaced by the api in US4 (T109).
function PortalAccess({ row }: { row: any }) {
  const qc = useQueryClient();
  const db = supabase as any;
  const refresh = () => qc.invalidateQueries();
  if (row.portalUserId)
    return (
      <Button
        size="sm"
        variant="ghost"
        title="Remove portal access"
        onClick={async () => {
          if (!confirm(`Remove portal access for ${row.name}?`)) return;
          const { error } = await db.rpc("unlink_client_portal", { _client_id: row.id });
          if (error) return toast.error(error.message);
          toast.success("Portal access removed");
          refresh();
        }}
      >
        <Globe className="h-4 w-4 text-primary" />
      </Button>
    );
  return (
    <Button
      size="sm"
      variant="ghost"
      title="Give portal access"
      onClick={async () => {
        const email = prompt("Client's login email", row.email ?? "");
        if (!email) return;
        const { error } = await db.rpc("link_client_portal", { _client_id: row.id, _email: email });
        if (error) {
          toast.error(error.message);
          return refresh();
        }
        toast.success("Portal access granted");
        refresh();
      }}
    >
      <Globe className="h-4 w-4 text-muted-foreground" />
    </Button>
  );
}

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
      actions={(r) => <PortalAccess row={r} />}
    />
  );
}
