import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Globe, LogOut } from "lucide-react";
import mark from "@/assets/tekrem-mark.png";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/erp/data-page";
import { docNumber, money, shortDate, PRIORITIES, humanize } from "@/lib/erp";

const db = supabase as any;

export const Route = createFileRoute("/_authenticated/portal")({
  head: () => ({ meta: [{ title: "Client portal — Tekrem Innovations" }, { name: "description", content: "Your projects, invoices and support requests with Tekrem." }, { property: "og:title", content: "Client portal — Tekrem Innovations" }, { property: "og:description", content: "Your projects, invoices and support requests with Tekrem." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PortalShell,
});

function PortalShell() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border/60 bg-background/80 px-6 backdrop-blur">
        <img src={mark} alt="Tekrem" className="h-8 w-8 rounded-full" />
        <span className="text-sm font-bold tracking-wide">TEKREM CLIENT PORTAL</span>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={signOut}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
      </header>
      <main className="mx-auto max-w-6xl p-6"><PortalPage /></main>
    </div>
  );
}

function PortalPage() {
  const qc = useQueryClient();
  const [f, setF] = useState({ subject: "", description: "", priority: "medium" });
  const q = useQuery({
    queryKey: ["portal"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data: clients } = await db.from("clients").select("id, name").eq("portal_user_id", u.user?.id);
      const ids = (clients ?? []).map((c: any) => c.id);
      if (!ids.length) return { clients: [], projects: [], invoices: [], tickets: [], uid: u.user?.id };
      const [p, i, t] = await Promise.all([
        db.from("projects").select("id, name, code, status, progress, due_date").in("client_id", ids),
        db.from("invoices").select("id, invoice_number, total, amount_paid, status, due_date, currency").in("client_id", ids),
        db.from("support_tickets").select("*").in("client_id", ids).order("created_at", { ascending: false }),
      ]);
      return { clients, projects: p.data ?? [], invoices: i.data ?? [], tickets: t.data ?? [], uid: u.user?.id };
    },
  });
  const d = q.data;
  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!d?.clients.length)
    return (
      <Card><CardContent className="p-6 text-sm text-muted-foreground">
        This portal shows a client's own projects, invoices and support requests. Your account isn't linked to a client company yet — ask your Tekrem account manager to give your email portal access.
      </CardContent></Card>
    );

  const raise = async () => {
    if (!f.subject.trim()) return;
    const { error } = await db.from("support_tickets").insert({ ...f, ticket_number: docNumber("TKT"), client_id: d.clients[0].id, created_by: d.uid, status: "open", category: "service_request" });
    if (error) return toast.error(error.message);
    toast.success("Request sent to Tekrem support");
    setF({ subject: "", description: "", priority: "medium" });
    qc.invalidateQueries({ queryKey: ["portal"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight"><Globe className="h-6 w-6 text-primary" />{d.clients[0].name}</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Projects</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {d.projects.map((p: any) => (
              <div key={p.id} className="rounded-md border p-3">
                <div className="flex justify-between"><span className="font-medium">{p.name}</span><StatusBadge value={p.status} /></div>
                <Progress value={p.progress} className="mt-2 h-1.5" />
                <p className="mt-1 text-xs text-muted-foreground">{p.progress}% · due {shortDate(p.due_date)}</p>
              </div>
            ))}
            {!d.projects.length && <p className="text-sm text-muted-foreground">No projects yet.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Invoices</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {d.invoices.map((i: any) => (
              <div key={i.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div><p className="font-mono text-xs">{i.invoice_number}</p><p className="text-xs text-muted-foreground">Due {shortDate(i.due_date)}</p></div>
                <div className="text-right"><p className="font-semibold">{money(i.total, i.currency)}</p><StatusBadge value={i.status} /></div>
              </div>
            ))}
            {!d.invoices.length && <p className="text-sm text-muted-foreground">No invoices.</p>}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Support requests</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-4">
            <Input className="sm:col-span-3" placeholder="What do you need help with?" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
            <Select value={f.priority} onValueChange={(v) => setF({ ...f, priority: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{humanize(p)}</SelectItem>)}</SelectContent>
            </Select>
            <Textarea className="sm:col-span-4" placeholder="Details" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            <Button className="sm:col-span-4 sm:w-40" onClick={raise}>Send request</Button>
          </div>
          {d.tickets.map((t: any) => (
            <div key={t.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
              <div><p className="font-medium">{t.subject}</p><p className="font-mono text-xs text-muted-foreground">{t.ticket_number} · {shortDate(t.created_at)}</p></div>
              <StatusBadge value={t.status} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
