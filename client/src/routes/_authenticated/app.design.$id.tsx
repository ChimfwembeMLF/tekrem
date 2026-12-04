import { createFileRoute } from "@tanstack/react-router";
import { Palette } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/erp/data-page";
import {
  DetailBack,
  DetailField,
  DetailHeader,
  DetailLinkRow,
  DetailLoader,
  DetailNotFound,
  DetailSection,
} from "@/components/erp/detail-kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord } from "@/features/records";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/design/$id")({
  head: () => ({ meta: [{ title: "Design brief — Tekrem" }] }),
  component: DesignBriefDetail,
});

function DesignBriefDetail() {
  const { id } = Route.useParams();
  const brief = useQuery({ queryKey: ["records", "design-briefs", id], queryFn: () => getRecord("design-briefs", id) });
  const b = brief.data as any;
  const client = useQuery({
    queryKey: ["records", "clients", b?.clientId],
    queryFn: () => getRecord("clients", b.clientId),
    enabled: !!b?.clientId,
  });
  const project = useQuery({
    queryKey: ["records", "projects", b?.projectId],
    queryFn: () => getRecord("projects", b.projectId),
    enabled: !!b?.projectId,
  });

  if (brief.isLoading) return <DetailLoader />;
  if (!b) return <DetailNotFound label="design brief" />;

  const c = client.data as any;
  const proj = project.data as any;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/design" label="Design" />
        <DetailHeader
          icon={<Palette className="h-5 w-5" />}
          title={b.title}
          subtitle={c?.name}
          right={<StatusBadge value={b.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Brief</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Dimensions" value={b.dimensions} />
          <DetailField label="Colour profile" value={b.colourProfile} />
          <DetailField label="Due" value={b.dueDate ? shortDate(b.dueDate) : null} />
          {b.objective && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Objective" value={b.objective} />
            </div>
          )}
          {b.deliverables && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Deliverables" value={b.deliverables} />
            </div>
          )}
          {b.brandGuidelines && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Brand guidelines" value={b.brandGuidelines} />
            </div>
          )}
        </CardContent>
      </Card>

      {(c || proj) && (
        <DetailSection title="Related">
          <div className="divide-y divide-border/60">
            {c && (
              <DetailLinkRow to="/app/clients/$id" params={{ id: c.id }} primary={c.name} secondary="Client" />
            )}
            {proj && (
              <DetailLinkRow
                to="/app/projects/$id"
                params={{ id: proj.id }}
                primary={proj.name}
                secondary="Project"
                right={<StatusBadge value={proj.status} />}
              />
            )}
          </div>
        </DetailSection>
      )}
    </div>
  );
}
