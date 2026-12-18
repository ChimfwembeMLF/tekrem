import { useEffect, useRef, useState } from "react";
import { Loader2, LifeBuoy, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api-client";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const GREETING =
  "Hi! I'm Tekrem's support assistant. Ask me about our services, your account, or a problem you're having — and I'll help or point you to the right next step.";

const FALLBACK =
  "I'm having trouble answering right now. Please tap “Raise a ticket” and our team will follow up with you directly.";

export interface SupportChatProps {
  accent?: string;
  /** Switch the parent surface to the ticket-raising flow. */
  onRaiseTicket?: () => void;
}

/** Conversational support assistant backed by POST /support/public/chat. Anonymous-friendly. */
export function SupportChat({ accent, onRaiseTicket }: SupportChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setSending(true);
    try {
      // Send only the real turns (skip the canned greeting) so the model sees a clean history.
      const history = next.filter((m, i) => !(i === 0 && m.role === "assistant"));
      const res = await apiClient.post<{ reply: string }>("/support/public/chat", {
        messages: history.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [...prev, { role: "assistant", content: res.reply || FALLBACK }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: FALLBACK }]);
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  return (
    <div className="flex h-[26rem] flex-col">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.map((m, i) =>
          m.role === "assistant" ? (
            <div key={i} className="flex items-start gap-2">
              <span
                className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white"
                style={{ background: accent ?? "var(--primary, #6d28d9)" }}
              >
                <LifeBuoy className="h-4 w-4" />
              </span>
              <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-sm">
                {m.content}
              </div>
            </div>
          ) : (
            <div key={i} className="flex justify-end">
              <div
                className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm px-3 py-2 text-sm text-white"
                style={{ background: accent ?? "var(--primary, #6d28d9)" }}
              >
                {m.content}
              </div>
            </div>
          ),
        )}
        {sending && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…
          </div>
        )}
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-end gap-2">
          <Textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Type your message…"
            className="max-h-28 min-h-[2.5rem] resize-none"
          />
          <Button
            type="button"
            size="icon"
            onClick={send}
            disabled={sending || !input.trim()}
            className="h-10 w-10 shrink-0 text-white"
            style={accent ? { background: accent } : undefined}
            aria-label="Send"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        {onRaiseTicket && (
          <button
            type="button"
            onClick={onRaiseTicket}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Sparkles className="h-3.5 w-3.5" /> Raise a ticket instead
          </button>
        )}
      </div>
    </div>
  );
}
