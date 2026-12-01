import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import logo from "@/assets/tekrem-logo.png";

/**
 * Shared public layout for legal pages (privacy policy, terms of service).
 * Public by design — these URLs are referenced from the Google OAuth consent screen
 * and must be reachable without signing in.
 */
export function LegalShell({
  title,
  effectiveDate,
  children,
}: {
  title: string;
  effectiveDate: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-4xl items-center justify-between px-6">
          <Link to="/" className="flex items-center">
            <img src={logo} alt="Tekrem Innovation Solutions" className="h-9 w-auto" />
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link to="/privacy" className="transition-colors hover:text-primary">
              Privacy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-primary">
              Terms
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Effective date: {effectiveDate}</p>
        <div className="legal-prose mt-10 space-y-6 leading-relaxed text-muted-foreground">
          {children}
        </div>
      </main>

      <footer className="bg-[#1B1B1B] py-10 text-white">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <img src={logo} alt="Tekrem" className="h-8 w-auto brightness-0 invert" />
          <span className="text-sm text-white/60">
            © {new Date().getFullYear()} Tekrem Innovation Solutions. All rights reserved.
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-white/45">
            Lusaka · Zambia
          </span>
        </div>
      </footer>
    </div>
  );
}

/** Section heading inside a legal page. */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}
