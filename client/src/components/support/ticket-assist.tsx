import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Loader2, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/data-page";
import { apiClient, ApiError } from "@/lib/api-client";
import { updateRecord } from "@/features/records";
import { humanize } from "@/lib/erp";

interface AssistResult {
  summary: string;
  suggestedReply: string;
  priority: string;
  category: string;
}

export interface TicketAssistProps {
  ticket: {
    id: string;
    subject: string;
    description?: string | null;
    category?: string | null;
    priority?: string | null;
  };
}

/** Staff agent-assist: summarise the ticket, draft a reply and apply recommended triage. */
export function TicketAssist({ ticket }: TicketAssistProps) {
  const qc = useQueryClient();
  const [result, setResult] = useState<AssistResult | null>(null);
  const [copied, setCopied] = useState(false);

  const assist = useMutation({
    mutationFn: () =>
      apiClient.post<AssistResult>("/support-tickets/assist", {
        subject: ticket.subject,
        description: ticket.description || undefined,
        category: ticket.category || undefined,
        priority: ticket.priority || undefined,
      }),
    onSuccess: (r) => setResult(r),
    onError: (e) =>
      toast.error(e instanceof ApiError ? e.message : "Could not generate a suggestion"),
  });

  const applyTriage = useMutation({
    mutationFn: () =>
      updateRecord("support-tickets", ticket.id, {
        priority: result!.priority,
        category: result!.category,
      }),
    onSuccess: () => {
      toast.success("Priority and category updated");
      qc.invalidateQueries({ queryKey: ["records", "support-tickets", ticket.id] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not update the ticket"),
  });

  const copyReply = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.suggestedReply);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy — select and copy manually");
    }
  };

  const triageChanged =
    result &&
    (result.priority !== (ticket.priority ?? "") || result.category !== (ticket.category ?? ""));

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <Sparkles className="h-4 w-4 text-primary" /> AI assist
        </CardTitle>
        <Button
          size="sm"
          variant="outline"
          onClick={() => assist.mutate()}
          disabled={assist.isPending}
        >
          {assist.isPending ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <Wand2 className="mr-1.5 h-4 w-4" />
          )}
          {result ? "Regenerate" : "Suggest a reply"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {!result && !assist.isPending && (
          <p className="text-sm text-muted-foreground">
            Summarise this ticket, draft a reply for you to edit, and recommend a priority and
            category.
          </p>
        )}

        {result && (
          <>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Summary
              </p>
              <p className="text-sm">{result.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-sm">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  Priority
                </span>
                <StatusBadge value={result.priority} />
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  Category
                </span>
                <span className="font-medium">{humanize(result.category)}</span>
              </div>
              {triageChanged && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => applyTriage.mutate()}
                  disabled={applyTriage.isPending}
                >
                  {applyTriage.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Apply triage
                </Button>
              )}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Suggested reply
                </p>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={copyReply}>
                  {copied ? (
                    <Check className="mr-1 h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="mr-1 h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <div className="whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-3 text-sm">
                {result.suggestedReply}
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground">
              AI-generated — review before sending. Don't rely on any figures or dates it states.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
