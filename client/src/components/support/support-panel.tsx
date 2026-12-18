import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ArrowLeft, CheckCircle2, Loader2, LifeBuoy, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { apiClient, ApiError } from "@/lib/api-client";
import { useSession } from "@/features/auth";
import { createRecord } from "@/features/records";
import { humanize, shortDate, PRIORITIES } from "@/lib/erp";
import { SupportChat } from "./support-chat";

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

const INTENTS = [
  { key: "billing", label: "Billing", priority: "high" },
  { key: "technical", label: "A problem", priority: "high" },
  { key: "service_request", label: "A change", priority: "medium" },
  { key: "general", label: "Something else", priority: "low" },
] as const;

export interface SupportPanelProps {
  source?: string;
  category?: string;
  accent?: string;
  title?: string;
  /** When provided, renders a close button in the header (used by the floating widget). */
  onClose?: () => void;
}

/** Interactive support intake (chips + AI-structured box → review) + status lookup. */
export function SupportPanel({ source, category, accent, title, onClose }: SupportPanelProps) {
  const qc = useQueryClient();
  const { user } = useSession();
  const clientId = user?.portalClientIds?.[0] ?? null;
  const authed = Boolean(clientId);

  const [mode, setMode] = useState<"chat" | "new" | "status">("chat");
  const [step, setStep] = useState<"compose" | "review" | "done">("compose");

  // Compose
  const [text, setText] = useState("");
  const [intent, setIntent] = useState<string>("");
  const [assisting, setAssisting] = useState(false);

  // Review (editable draft)
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [aiUsed, setAiUsed] = useState(false);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState<string | null>(null);

  // Status lookup
  const [reference, setReference] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupState, setLookupState] = useState<"idle" | "checking" | "error">("idle");
  const [lookupError, setLookupError] = useState("");
  const [result, setResult] = useState<TicketStatusResult | null>(null);

  const resolvedCategory = intent || category || "general";

  const toReview = async () => {
    if (text.trim().length < 5) return setError("Tell us a bit more so we can help.");
    setError("");
    setAssisting(true);
    const fallback = () => {
      setSubject(text.trim().replace(/\s+/g, " ").slice(0, 80));
      setDescription(text.trim());
      setPriority(INTENTS.find((i) => i.key === intent)?.priority ?? "medium");
      setAiUsed(false);
    };
    try {
      const r = await apiClient.post<{
        ok: boolean;
        subject?: string;
        priority?: string;
        description?: string;
      }>("/support/public/assist", {
        text: text.trim(),
        category: resolvedCategory,
      });
      if (r.ok && r.subject) {
        setSubject(r.subject);
        setDescription(r.description || text.trim());
        setPriority(r.priority || INTENTS.find((i) => i.key === intent)?.priority || "medium");
        setAiUsed(true);
      } else {
        fallback();
      }
    } catch {
      fallback();
    } finally {
      setAssisting(false);
      setStep("review");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3) return setError("Add a short subject.");
    if (!authed) {
      if (name.trim().length < 2) return setError("Please enter your name.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Enter a valid email.");
    }
    setError("");
    setSending(true);
    try {
      let ref: string;
      if (authed) {
        const row = await createRecord<{ id: string; ticketNumber: string }>("support-tickets", {
          subject: subject.trim(),
          description: description.trim() || undefined,
          priority,
          category: resolvedCategory,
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
          category: resolvedCategory,
          source: source || undefined,
        });
        ref = res.ticketNumber;
      }
      setTicket(ref);
      setStep("done");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not send your request. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const restart = () => {
    setStep("compose");
    setText("");
    setIntent("");
    setSubject("");
    setDescription("");
    setTicket(null);
    setError("");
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
      setLookupError(err instanceof ApiError ? err.message : "Could not check that request.");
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
          <h2 className="font-display text-lg font-semibold leading-none">
            {title || "Get support"}
          </h2>
          <p className="text-xs text-muted-foreground">
            Tell us what you need — we'll shape the rest.
          </p>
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

      {authed && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-xs">
          <span className="text-muted-foreground">
            Signed in as{" "}
            <span className="font-medium text-foreground">{user?.fullName || user?.email}</span>
          </span>
          <Link
            to="/portal/support"
            onClick={onClose}
            className="flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
          >
            Your requests <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 text-sm font-medium">
        {(
          [
            ["chat", "Ask"],
            ["new", "New request"],
            ["status", "Check status"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setMode(key)}
            className={`rounded-lg py-1.5 transition-colors ${mode === key ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "chat" ? (
        <SupportChat accent={accent} onRaiseTicket={() => setMode("new")} />
      ) : mode === "status" ? (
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
                <span className="font-mono text-xs text-muted-foreground">
                  {result.ticketNumber}
                </span>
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
      ) : step === "done" ? (
        <div className="py-4 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 font-display text-lg font-semibold">Request received</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Your reference is{" "}
            <span className="font-mono font-medium text-foreground">{ticket}</span>.
            {authed
              ? " Track it any time under Support in your portal."
              : ` We've emailed ${email} and our team will follow up.`}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="outline" onClick={restart}>
              Submit another
            </Button>
            {authed && (
              <Button
                asChild
                style={accent ? { background: accent } : undefined}
                className="text-white"
              >
                <Link to="/portal/support" onClick={onClose}>
                  View your requests
                </Link>
              </Button>
            )}
          </div>
        </div>
      ) : step === "review" ? (
        <form onSubmit={submit} className="space-y-3">
          {aiUsed && (
            <p className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">
              <Sparkles className="h-3.5 w-3.5" /> We drafted this from your message — edit anything
              before sending.
            </p>
          )}
          {!authed && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
          )}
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
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={() => setStep("compose")}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <Button
              type="submit"
              className="flex-1 text-white"
              style={accent ? { background: accent } : undefined}
              disabled={sending}
            >
              {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send request
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          <div>
            <Label>What's this about?</Label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {INTENTS.map((i) => {
                const active = intent === i.key;
                return (
                  <button
                    key={i.key}
                    type="button"
                    onClick={() => setIntent(active ? "" : i.key)}
                    className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                      active
                        ? "border-transparent text-white"
                        : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                    style={active ? { background: accent ?? "var(--primary, #6d28d9)" } : undefined}
                  >
                    {i.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="msg">Describe what you need</Label>
            <Textarea
              id="msg"
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. Our invoice INV-204 looks wrong and it's holding up payment — can someone check it?"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button
            type="button"
            onClick={toReview}
            className="w-full text-white"
            style={accent ? { background: accent } : undefined}
            disabled={assisting}
          >
            {assisting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Continue
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">Powered by Tekrem</p>
        </div>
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
