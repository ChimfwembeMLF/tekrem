import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Receipt } from "lucide-react";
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
import { StatusBadge } from "@/components/erp/data-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecord } from "@/features/records";
import { humanize, money, shortDate } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/app/finance/expenses/$id")({
  head: () => ({ meta: [{ title: "Expense — Tekrem" }] }),
  component: ExpenseDetail,
});

function ExpenseDetail() {
  const { id } = Route.useParams();
  const expense = useQuery({
    queryKey: ["records", "expenses", id],
    queryFn: () => getRecord("expenses", id),
  });
  const x = expense.data as any;
  const supplier = useQuery({
    queryKey: ["records", "suppliers", x?.supplierId],
    queryFn: () => getRecord("suppliers", x.supplierId),
    enabled: !!x?.supplierId,
  });
  const project = useQuery({
    queryKey: ["records", "projects", x?.projectId],
    queryFn: () => getRecord("projects", x.projectId),
    enabled: !!x?.projectId,
  });

  if (expense.isLoading) return <DetailLoader />;
  if (!x) return <DetailNotFound label="expense" />;

  const sup = supplier.data as any;
  const proj = project.data as any;

  return (
    <div className="space-y-6">
      <div>
        <DetailBack to="/app/finance" label="Finance" />
        <DetailHeader
          icon={<Receipt className="h-5 w-5" />}
          title={money(Number(x.amount))}
          subtitle={x.category ? humanize(x.category) : "Expense"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <DetailField label="Amount" value={money(Number(x.amount))} />
          <DetailField label="Category" value={x.category ? humanize(x.category) : null} />
          <DetailField label="Spent on" value={x.spentAt ? shortDate(x.spentAt) : null} />
          <DetailField
            label="Receipt"
            value={
              x.receiptUrl ? (
                <a
                  href={x.receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  View receipt
                </a>
              ) : null
            }
          />
          {x.description && (
            <div className="col-span-2 md:col-span-3">
              <DetailField label="Description" value={x.description} />
            </div>
          )}
        </CardContent>
      </Card>

      {(sup || proj) && (
        <DetailSection title="Related">
          <div className="divide-y divide-border/60">
            {sup && (
              <DetailLinkRow
                to="/app/suppliers/$id"
                params={{ id: sup.id }}
                primary={sup.name}
                secondary="Supplier"
              />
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
            {!sup && !proj && <DetailEmpty>No linked records.</DetailEmpty>}
          </div>
        </DetailSection>
      )}
    </div>
  );
}
