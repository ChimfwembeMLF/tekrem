import { useState } from "react";
import { MessageSquare, X } from "lucide-react";
import { SupportPanel } from "./support-panel";

/** Floating support launcher + panel, mounted app-wide on public pages (see __root). */
export function SupportWidget({ source = "website" }: { source?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {open && (
        <div
          className="fixed bottom-24 right-5 z-[60] w-[380px] max-w-[calc(100vw-2.5rem)] max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl"
          role="dialog"
          aria-label="Support"
        >
          <SupportPanel source={source} onClose={() => setOpen(false)} />
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close support" : "Get support"}
        className="fixed bottom-5 right-5 z-[60] grid h-14 w-14 place-items-center rounded-full bg-brand-gradient text-white shadow-glow transition-transform hover:scale-105"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0)" }}
      >
        {open ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>
    </>
  );
}
