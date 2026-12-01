import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  ArrowUpRight,
  Globe,
  Smartphone,
  Zap,
  Cloud,
  BarChart3,
  ShieldCheck,
  Users,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import logo from "@/assets/tekrem-logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tekrem Innovation Solutions — Software, IT, Creative & Print" },
      {
        name: "description",
        content:
          "Tekrem Innovation Solutions builds software, websites and apps, cloud, cybersecurity, managed IT, branding and print from Lusaka, Zambia — minus the jargon.",
      },
      { property: "og:title", content: "Tekrem Innovation Solutions" },
      {
        property: "og:description",
        content:
          "We turn half-baked ideas into shipped software, sharp brands and systems that just work.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

type Service = {
  icon: typeof Globe;
  title: string;
  desc: string;
  tint: "blue" | "mauve";
};

const services: Service[] = [
  {
    icon: Globe,
    title: "Web Development",
    desc: "Sites and web apps that load fast, look sharp, and don't fall over when everyone shows up at once.",
    tint: "blue",
  },
  {
    icon: Smartphone,
    title: "Mobile Apps",
    desc: "iOS and Android apps your customers will actually keep on the first page of their phone.",
    tint: "mauve",
  },
  {
    icon: Zap,
    title: "AI Solutions",
    desc: "The genuinely useful kind of AI — automating the boring bits so your people do the clever bits.",
    tint: "blue",
  },
  {
    icon: Cloud,
    title: "Cloud Infrastructure",
    desc: "Set-it-and-mostly-forget-it cloud that scales when you grow and naps quietly when you don't.",
    tint: "mauve",
  },
  {
    icon: BarChart3,
    title: "Data Analytics",
    desc: "Dashboards that answer the question you actually asked, instead of raising five new ones.",
    tint: "blue",
  },
  {
    icon: ShieldCheck,
    title: "Cybersecurity",
    desc: "The locks, alarms and good habits that keep the bad actors bored and your data boring to them.",
    tint: "mauve",
  },
];

const why = [
  {
    icon: ShieldCheck,
    title: "We've seen some things",
    desc: "Launches, late nights, weird bugs at 2am — we've shipped through all of it, so your project isn't our first rodeo.",
    tag: "Been around the block",
  },
  {
    icon: Zap,
    title: "Curious to a fault",
    desc: "We play with the new stuff on weekends so you get the good ideas on weekdays — without being anyone's lab experiment.",
    tag: "Happily nerdy",
  },
  {
    icon: Users,
    title: "We actually listen",
    desc: "No buzzword bingo, no disappearing act after launch. We ask the awkward questions early and stick around after go-live.",
    tag: "Still replies to emails",
  },
];

const promises = [
  { value: "Hi 👋", label: "a real human replies" },
  { value: "Lusaka", label: "born & built right here" },
  { value: "No lock-in", label: "take your code and run" },
  { value: "Plain talk", label: "zero buzzword bingo" },
];

const navCls =
  "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";

// Subtle dotted-grid texture — the modern replacement for the old wave dividers.
const dotGrid: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(circle, rgba(13,58,105,0.07) 1px, transparent 1px)",
  backgroundSize: "26px 26px",
};

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center">
            <img src={logo} alt="Tekrem Innovation Solutions" className="h-9 w-auto" />
          </Link>
          <nav className="hidden items-center gap-9 md:flex">
            <a href="#services" className={navCls}>
              What we make
            </a>
            <a href="#why" className={navCls}>
              Why Tekrem
            </a>
            <a href="#contact" className={navCls}>
              Say hello
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="rounded-full">
                Sign in
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" className="rounded-full bg-brand-gradient px-5 text-white">
                Open Tekrem
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-hero">
        <div className="pointer-events-none absolute inset-0" style={dotGrid} />
        {/* aurora blobs */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-secondary/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-10 h-112 w-112 rounded-full bg-primary/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-6 pb-24 pt-20 lg:grid-cols-12 lg:pb-32 lg:pt-28">
          {/* Copy */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-1.5 text-sm font-medium text-foreground shadow-elegant backdrop-blur">
              <Sparkles className="h-4 w-4 text-primary-glow" />
              Software studio · Lusaka, Zambia
            </span>

            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Wild ideas,
              <br />
              <span className="text-gradient-brand">actually shipped.</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg text-muted-foreground sm:text-xl">
              We build the software, sites and systems that make your business
              hum — minus the jargon, plus a little bit of fun.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="h-13 gap-2 rounded-full bg-brand-gradient px-7 text-base font-semibold text-white shadow-glow transition-transform duration-300 hover:scale-[1.03]"
                >
                  Kick the tyres — free trial
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <a href="https://tekreminnovations.com" target="_blank" rel="noreferrer">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-13 gap-2 rounded-full border-border bg-card px-7 text-base font-semibold shadow-elegant transition-transform duration-300 hover:scale-[1.03]"
                >
                  <MessageCircle className="h-5 w-5" />
                  Tell us your idea
                </Button>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-glow" />
                No lock-in
              </span>
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                Plain language
              </span>
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Humans who reply
              </span>
            </div>
          </div>

          {/* Faux product window */}
          <div className="relative lg:col-span-6">
            <div className="relative rounded-2xl border border-border bg-card shadow-glow">
              {/* window chrome */}
              <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-destructive/70" />
                <span className="h-3 w-3 rounded-full bg-warning/80" />
                <span className="h-3 w-3 rounded-full bg-success/80" />
                <span className="ml-3 rounded-md bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  tekrem · workspace
                </span>
              </div>
              {/* body */}
              <div className="flex">
                <div className="hidden w-16 flex-col items-center gap-4 border-r border-border bg-primary py-5 sm:flex">
                  <img src={logo} alt="" className="h-6 w-auto brightness-0 invert" />
                  <span className="h-8 w-8 rounded-lg bg-white/20" />
                  <span className="h-8 w-8 rounded-lg bg-white/10" />
                  <span className="h-8 w-8 rounded-lg bg-white/10" />
                </div>
                <div className="flex-1 space-y-4 p-5">
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-24 rounded-full bg-foreground/80" />
                    <div className="h-7 w-20 rounded-full bg-brand-gradient" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {["bg-primary/10", "bg-secondary/25", "bg-primary-glow/10"].map(
                      (c, i) => (
                        <div key={i} className={`rounded-xl ${c} p-3`}>
                          <div className="h-2 w-10 rounded-full bg-foreground/20" />
                          <div className="mt-3 h-4 w-14 rounded-full bg-foreground/60" />
                        </div>
                      ),
                    )}
                  </div>
                  {/* bar chart */}
                  <div className="rounded-xl border border-border p-4">
                    <div className="h-2 w-16 rounded-full bg-foreground/20" />
                    <div className="mt-4 flex h-24 items-end gap-2">
                      {[40, 65, 50, 80, 60, 95, 72].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-t-md bg-brand-gradient"
                          style={{ height: `${h}%`, opacity: 0.55 + i * 0.06 }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* floating accent chip */}
            <div className="absolute -bottom-5 -left-5 hidden items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 shadow-elegant sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-success/15 text-success">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="text-left">
                <div className="text-xs font-semibold">Shipped on Friday</div>
                <div className="text-[11px] text-muted-foreground">not "soon™"</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="border-t border-border bg-background py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-14 max-w-2xl">
            <span className="text-sm font-semibold uppercase tracking-wider text-primary-glow">
              What we make
            </span>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">
              A little bit of everything — done properly
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              From a landing page to a whole ERP, we pick the simplest thing that
              works and build it like it's ours.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <div
                key={s.title}
                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-7 shadow-elegant transition-all duration-300 hover:-translate-y-1 hover:shadow-glow"
              >
                <div
                  className={`mb-5 grid h-12 w-12 place-items-center rounded-xl transition-colors duration-300 group-hover:bg-brand-gradient group-hover:text-white ${
                    s.tint === "blue"
                      ? "bg-primary/10 text-primary"
                      : "bg-secondary/25 text-secondary-foreground"
                  }`}
                >
                  <s.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted-foreground">
                  {s.desc}
                </p>
                <div className="mt-5 flex items-center gap-1 text-sm font-semibold text-primary-glow opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
                  Tell me more
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Tekrem */}
      <section
        id="why"
        className="relative overflow-hidden border-t border-border bg-muted/40 py-24"
      >
        <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-secondary/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6">
          <div className="mb-14 max-w-2xl">
            <span className="text-sm font-semibold uppercase tracking-wider text-primary-glow">
              Why Tekrem
            </span>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">
              We're the good kind of nerds
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Equal parts craft and common sense. We sweat the details so you
              never have to learn what a "webhook" is.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {why.map((w) => (
              <div
                key={w.title}
                className="group rounded-2xl border border-border bg-card p-7 shadow-elegant transition-all duration-300 hover:-translate-y-1 hover:shadow-glow"
              >
                <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow">
                  <w.icon className="h-7 w-7" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">{w.title}</h3>
                <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
                  {w.desc}
                </p>
                <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-accent-foreground">
                  <Sparkles className="h-3.5 w-3.5" />
                  {w.tag}
                </span>
              </div>
            ))}
          </div>

          {/* promises strip */}
          <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
            {promises.map((p) => (
              <div key={p.label} className="bg-card p-6 text-center">
                <div className="font-display text-2xl font-bold text-foreground">
                  {p.value}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{p.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="bg-background px-6 py-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-primary px-6 py-20 text-center shadow-glow">
          <div className="pointer-events-none absolute inset-0" style={dotGrid} />
          <div className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-secondary/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-80 w-80 rounded-full bg-primary-glow/30 blur-3xl" />

          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-display text-4xl font-bold tracking-tight text-white md:text-5xl">
              Got a half-baked idea? Perfect.
            </h2>
            <p className="mt-5 text-lg text-white/75">
              Bring us the napkin sketch, the "wouldn't it be cool if…", the thing
              you've been putting off. We'll figure out the rest together.
            </p>

            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <a href="https://tekreminnovations.com" target="_blank" rel="noreferrer">
                <Button
                  size="lg"
                  className="h-13 gap-2 rounded-full bg-white px-8 text-base font-semibold text-primary transition-transform duration-300 hover:scale-[1.03] hover:bg-white"
                >
                  Start something with us
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </a>
              <Link to="/auth">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-13 gap-2 rounded-full border-white/25 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 hover:text-white"
                >
                  Staff sign in
                </Button>
              </Link>
            </div>

            <p className="mt-10 text-sm text-white/55">
              Made with too much coffee in Lusaka, Zambia ☕
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <img src={logo} alt="Tekrem" className="h-8 w-auto" />
          <span className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Tekrem Innovation Solutions. All rights reserved.
          </span>
          <nav className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="/privacy" className="transition-colors hover:text-foreground">
              Privacy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-foreground">
              Terms
            </Link>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground/70">
              Lusaka · Zambia
            </span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
