import { createFileRoute } from "@tanstack/react-router";
import { CheckSquare } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/erp/data-page";
import {
  DetailBack,
  DetailEmpty,
  DetailField,
  DetailHeader,
  DetailLinkRow,
  DetailLoader,
  DetailNotFound,
  DetailSection,
} from "@/components/erp/detail-kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord, useResourceList } from "@/features/records";
import { shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/tasks/$id")({
  head: () => ({ meta: [{ title: "Task — Tekrem" }] }),
  component: TaskDetail,
});

function TaskDetail() {
  const { id } = Route.useParams();
  const task = useQuery({ queryKey: ["records", "tasks", id], queryFn: () => getRecord("tasks", id) });
  const t = task.data as any;
  const project = useQuery({
    queryKey: ["records", "projects", t?.projectId],
    queryFn: () => getRecord("projects", t.projectId),
    enabled: !!t?.projectId,
  });
  const comments = useResourceList("task-comments", { taskId: id, sort: "createdAt", order: "ASC", take: 200 });

  if (task.isLoading) return <DetailLoader />;
  if (!t) return <DetailNotFound label="task" />;

  const proj = project.data as any;
  const commentRows = (comments.data?.data ?? []) as any[];

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/tasks" label="Tasks" />
        <DetailHeader
          icon={<CheckSquare className="h-5 w-5" />}
          title={t.title}
          subtitle={proj?.name}
          right={<StatusBadge value={t.status} />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Priority" value={<StatusBadge value={t.priority} />} />
          <DetailField label="Due" value={t.dueDate ? shortDate(t.dueDate) : null} />
          <DetailField label="Estimated" value={t.estimatedHours != null ? `${t.estimatedHours}h` : null} />
          <DetailField label="Logged" value={t.loggedHours != null ? `${t.loggedHours}h` : null} />
          <DetailField label="Story points" value={t.storyPoints} />
          <DetailField label="Issue type" value={t.issueType} />
          {t.description && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Description" value={t.description} />
            </div>
          )}
        </CardContent>
      </Card>

      {proj && (
        <DetailSection title="Project">
          <div className="divide-y divide-border/60">
            <DetailLinkRow
              to="/app/projects/$id"
              params={{ id: proj.id }}
              primary={proj.name}
              secondary={proj.code}
              right={<StatusBadge value={proj.status} />}
            />
          </div>
        </DetailSection>
      )}

      <DetailSection title="Comments" count={commentRows.length}>
        <div className="divide-y divide-border/60">
          {commentRows.map((c) => (
            <div key={c.id} className="py-3">
              <p className="text-sm">{c.body}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{shortDate(c.createdAt)}</p>
            </div>
          ))}
          {commentRows.length === 0 && <DetailEmpty>No comments.</DetailEmpty>}
        </div>
      </DetailSection>
    </div>
  );
}
