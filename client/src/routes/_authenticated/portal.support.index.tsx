import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MessageCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusBadge } from "@/components/erp/data-page";
import { SupportChat } from "@/components/support/support-chat";
import { FilterChips, PortalEmpty, PortalListSkeleton } from "@/components/erp/portal-kit";
import { createRecord } from "@/features/records";
import { isOpenTicket, portalClientQuery, portalTicketsQuery } from "@/features/portal";
import { ApiError } from "@/lib/api-client";
import { humanize, shortDate, PRIORITIES } from "@/lib/erp";

export const Route = createFileRoute("/_authenticated/portal/support/")({
  component: PortalSupport,
});

function PortalSupport() {
  const qc = useQueryClient();
  const clients = useQuery(portalClientQuery);
  const tickets = useQuery(portalTicketsQuery);
  const client = clients.data?.data?.[0] ?? null;
  const all = tickets.data?.data ?? [];
  const [filter, setFilter] = useState("all");
  const rows = all.filter((t) => {
    if (filter === "open") return isOpenTicket(t);
    if (filter === "closed") return !isOpenTicket(t);
    return true;
  });

  const [open, setOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");

  const create = useMutation({
    mutationFn: () =>
      createRecord("support-tickets", {
        subject: subject.trim(),
        description: description.trim() || undefined,
        priority,
        category: "service_request",
        clientId: client?.id,
      }),
    onSuccess: () => {
      toast.success("Support request submitted");
      setOpen(false);
      setSubject("");
      setDescription("");
      setPriority("medium");
      qc.invalidateQueries({ queryKey: ["portal", "tickets"] });
    },
    onError: (e) =>
      toast.error(e instanceof ApiError ? e.message : "Could not submit your request"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Support</h1>
          <p className="text-sm text-muted-foreground">Raise and track requests with our team.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setChatOpen((v) => !v)}>
            <MessageCircle className="mr-1 h-4 w-4" />
            Ask assistant
          </Button>
          <Button size="sm" disabled={!client} onClick={() => setOpen(true)}>
            <Plus className="mr-1 h-4 w-4" />
            New request
          </Button>
        </div>
      </div>

      {chatOpen && (
        <Card>
          <CardContent className="p-4">
            <SupportChat
              onRaiseTicket={() => {
                setChatOpen(false);
                if (client) setOpen(true);
              }}
            />
          </CardContent>
        </Card>
      )}

      {all.length > 0 && (
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: all.length },
            { value: "open", label: "Open", count: all.filter(isOpenTicket).length },
            { value: "closed", label: "Resolved" },
          ]}
        />
      )}

      {tickets.isLoading && <PortalListSkeleton />}

      {!tickets.isLoading && rows.length === 0 && (
        <Card>
          <CardContent className="p-6">
            <PortalEmpty>
              {all.length === 0
                ? "No support requests yet. Raise one and we'll get on it."
                : "Nothing here right now."}
            </PortalEmpty>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {rows.map((t) => (
          <Link key={t.id} to="/portal/support/$id" params={{ id: t.id }} className="block">
            <Card className="transition hover:border-primary/40">
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{t.subject}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.ticketNumber} · {humanize(t.priority)} · {shortDate(t.createdAt)}
                    </p>
                  </div>
                  <StatusBadge value={t.status} />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>New support request</SheetTitle>
            <SheetDescription>Tell us what you need and we'll get on it.</SheetDescription>
          </SheetHeader>
          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (subject.trim().length < 3) return toast.error("Add a short subject");
              create.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Combobox
                options={PRIORITIES.map((p) => ({ value: p, label: humanize(p) }))}
                value={priority}
                onChange={setPriority}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="desc">Details</Label>
              <Textarea
                id="desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={create.isPending}>
              {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit request
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
