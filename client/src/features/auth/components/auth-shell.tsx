import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import logo from "@/assets/tekrem-logo.png";

interface AuthShellProps {
  children: ReactNode;
  /** Condensed display headline on the brand panel. */
  headline?: ReactNode;
  /** Supporting line under the headline. */
  subcopy?: string;
}

/**
 * Split auth layout per DESIGN.md: a deep-purple ({colors.surface-alt} #201547) color-block
 * brand panel with layered lavender flourishes, beside a warm-canvas area that centres the
 * page's card. The brand panel is hidden below lg; the card carries a logo for small screens.
 */
export function AuthShell({ children, headline, subcopy }: AuthShellProps) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Brand color-block */}
      <div className="relative hidden overflow-hidden bg-[#201547] lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* layered micro-accents */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#A98DF6] opacity-30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-[#592EB7] opacity-40 blur-3xl" />
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 rounded-full bg-[#C4B1F9] opacity-10 blur-3xl" />

        <Link to="/" className="relative z-10">
          <span className="font-display text-2xl font-semibold uppercase tracking-[0.18em] text-white">
            Tekrem
          </span>
        </Link>

        <div className="relative z-10 max-w-md">
          <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-[-0.02em] text-white">
            {headline ?? (
              <>
                One operating system for every{" "}
                <span className="text-[#C4B1F9]">Tekrem engagement.</span>
              </>
            )}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-white/70">
            {subcopy ??
              "Clients, projects, delivery, production, inventory and finance — in one place."}
          </p>
        </div>

        <span className="relative z-10 font-mono text-[11px] uppercase tracking-[0.24em] text-white/45">
          Tekrem Innovations
        </span>
      </div>

      {/* Canvas / card area */}
      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link to="/">
              <img src={logo} alt="Tekrem Innovations" className="h-10 w-auto" />
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
