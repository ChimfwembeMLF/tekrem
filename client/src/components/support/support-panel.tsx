import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Loader2, LifeBuoy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { apiClient, ApiError } from "@/lib/api-client";
import { useSession } from "@/features/auth";
import { createRecord } from "@/features/records";
import { humanize, shortDate, PRIORITIES } from "@/lib/erp";

interface TicketStatusResult {
  ticketNumber: string;
  subject: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  slaDueAt: string | null;
}

const DONE = new Set(["resolved", "closed"]);

export interface SupportPanelProps {
  source?: string;
  category?: string;
  accent?: string;
  title?: string;
  /** When provided, renders a close button in the header (used by the floating widget). */
  onClose?: () => void;
}

/** The support request form + status lookup, shared by the /embed page and the floating widget. */
export function SupportPanel({ source, category, accent, title, onClose }: SupportPanelProps) {
  const qc = useQueryClient();
  const { user } = useSession();
  // A signed-in portal client: file under their account instead of asking for name/email.
  const clientId = user?.portalClientIds?.[0] ?? null;
  const authed = Boolean(clientId);

  const [mode, setMode] = useState<"new" | "status">("new");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState<string | null>(null);

  const [reference, setReference] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupState, setLookupState] = useState<"idle" | "checking" | "error">("idle");
  const [lookupError, setLookupError] = useState("");
  const [result, setResult] = useState<TicketStatusResult | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3) return setError("Add a short subject.");
    if (!authed) {
      if (name.trim().length < 2) return setError("Please enter your name.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Enter a valid email.");
    }
    setError("");
    setStatus("sending");
    try {
      let ref: string;
      if (authed) {
        // Signed-in client: file under their account so it appears in their portal.
        const row = await createRecord<{ id: string; ticketNumber: string }>("support-tickets", {
          subject: subject.trim(),
          description: description.trim() || undefined,
          priority,
          category: category || "general",
          clientId,
        });
        ref = row.ticketNumber;
        qc.invalidateQueries({ queryKey: ["portal", "tickets"] });
      } else {
        const res = await apiClient.post<{ ticketNumber: string }>("/support/public", {
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          description: description.trim() || undefined,
          priority,
          category: category || undefined,
          source: source || undefined,
        });
        ref = res.ticketNumber;
      }
      setTicket(ref);
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(err instanceof ApiError ? err.message : "Could not send your request. Please try again.");
    }
  };

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reference.trim().length < 3) return setLookupError("Enter your request reference.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lookupEmail.trim()))
      return setLookupError("Enter the email you used.");
    setLookupError("");
    setLookupState("checking");
    setResult(null);
    try {
      const res = await apiClient.post<TicketStatusResult>("/support/public/status", {
        reference: reference.trim(),
        email: lookupEmail.trim(),
      });
      setResult(res);
      setLookupState("idle");
    } catch (err) {
      setLookupState("error");
      setLookupError(
        err instanceof ApiError ? err.message : "Could not check that request. Please try again.",
      );
    }
  };

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center gap-2">
        <span
          className="grid h-9 w-9 place-items-center rounded-xl text-white"
          style={{ background: accent ?? "var(--primary, #6d28d9)" }}
        >
          <LifeBuoy className="h-5 w-5" />
        </span>
        <div className="flex-1">
          <h2 className="font-display text-lg font-semibold leading-none">{title || "Get support"}</h2>
          <p className="text-xs text-muted-foreground">We usually reply within one business day.</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {authed ? (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-xs">
          <span className="text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{user?.fullName || user?.email}</span>
          </span>
          <Link
            to="/portal/support"
            onClick={onClose}
            className="flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
          >
            Your requests <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : (
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`rounded-lg py-1.5 transition-colors ${mode === "new" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            New request
          </button>
          <button
            type="button"
            onClick={() => setMode("status")}
            className={`rounded-lg py-1.5 transition-colors ${mode === "status" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            Check status
          </button>
        </div>
      )}

      {mode === "status" ? (
        <div className="space-y-4">
          <form onSubmit={lookup} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ref">Request reference</Label>
              <Input
                id="ref"
                placeholder="TKT-2026-000123"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lemail">Email used</Label>
              <Input
                id="lemail"
                type="email"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
              />
            </div>
            {lookupError && <p className="text-sm text-destructive">{lookupError}</p>}
            <Button
              type="submit"
              className="w-full text-white"
              style={accent ? { background: accent } : undefined}
              disabled={lookupState === "checking"}
            >
              {lookupState === "checking" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Check status
            </Button>
          </form>

          {result && (
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-muted-foreground">{result.ticketNumber}</span>
                <StatusPill status={result.status} />
              </div>
              <p className="mt-1 text-sm font-medium">{result.subject}</p>
              <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
                <KV k="Priority" v={humanize(result.priority)} />
                <KV k="Opened" v={shortDate(result.createdAt)} />
                <KV k="Last update" v={shortDate(result.updatedAt)} />
                {result.resolvedAt ? (
                  <KV k="Resolved" v={shortDate(result.resolvedAt)} />
                ) : (
                  <KV k="Response due" v={result.slaDueAt ? shortDate(result.slaDueAt) : "—"} />
                )}
              </dl>
            </div>
          )}
        </div>
      ) : status === "done" ? (
        <div className="py-4 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 font-display text-lg font-semibold">Request received</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Your reference is <span className="font-mono font-medium text-foreground">{ticket}</span>.
            {authed
              ? " Track it any time under Support in your portal."
              : ` We've emailed ${email} and our team will follow up.`}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setStatus("idle");
                setSubject("");
                setDescription("");
                setTicket(null);
              }}
            >
              Submit another
            </Button>
            {authed && (
              <Button asChild style={accent ? { background: accent } : undefined} className="text-white">
                <Link to="/portal/support" onClick={onClose}>
                  View your requests
                </Link>
              </Button>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          {!authed && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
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
            <Label htmlFor="desc">How can we help?</Label>
            <Textarea id="desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button
            type="submit"
            className="w-full text-white"
            style={accent ? { background: accent } : undefined}
            disabled={status === "sending"}
          >
            {status === "sending" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send request
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">Powered by Tekrem</p>
        </form>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const done = DONE.has(status);
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        done
          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-500"
          : "border-primary/30 bg-primary/15 text-primary"
      }`}
    >
      {humanize(status)}
    </span>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt>{k}</dt>
      <dd className="font-medium text-foreground">{v}</dd>
    </div>
  );
}
