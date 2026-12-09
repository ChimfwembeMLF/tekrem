import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  CheckCircle2,
  ChevronDown,
  Compass,
  PenTool,
  Code2,
  Bug,
  Rocket,
  Headset,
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

const faqs = [
  {
    q: "How does a project usually start?",
    a: "A no-pressure chat. You tell us the idea (napkin sketch welcome), we ask the awkward questions, then come back with a simple plan, a timeline and a number — before you commit to anything.",
  },
  {
    q: "What does it cost?",
    a: "It depends on scope, but we quote in plain figures with no surprise line items. Small builds start lean; bigger systems are phased so you see value early and never pay for a big-bang you can't use.",
  },
  {
    q: "Do you work with non-technical founders?",
    a: "Most of our clients are. We translate the tech into plain language, make the trade-offs clear, and never make you feel silly for asking what a 'webhook' is.",
  },
  {
    q: "Who owns the code?",
    a: "You do. No lock-in, no hostage situations — the code, accounts and content are yours to take anywhere, any time.",
  },
  {
    q: "What happens after launch?",
    a: "We stick around. Support, fixes and the occasional 2am save are part of the deal — go-live is the start of the relationship, not the end.",
  },
  {
    q: "Where are you based?",
    a: "Lusaka, Zambia — and we work with clients across the region and beyond, remotely and in person.",
  },
];

const navCls =
  "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";

// Subtle dotted-grid texture.
const dotGrid: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(circle, rgba(13,58,105,0.07) 1px, transparent 1px)",
  backgroundSize: "26px 26px",
};

/** Fade + rise on scroll into view (degrades to shown if the observer never fires). */
function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return setShown(true);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${
        shown ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
      }`}
    >
      {children}
    </div>
  );
}

function MockDiscovery() {
  return (
    <div className="w-full space-y-3">
      <div className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary">
          <Compass className="h-4 w-4" />
        </span>
        <div className="h-2.5 w-28 rounded-full bg-foreground/70" />
      </div>
      {[92, 70, 82].map((w, i) => (
        <div key={i} className="h-2 rounded-full bg-muted" style={{ width: `${w}%` }} />
      ))}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {["Goals", "Users", "Scope"].map((t) => (
          <span key={t} className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function MockDesign() {
  return (
    <div className="w-full overflow-hidden rounded-xl border border-border">
      <div className="flex items-center gap-1 border-b border-border bg-muted/60 px-2 py-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-foreground/30" />
        <span className="h-1.5 w-1.5 rounded-full bg-foreground/20" />
        <span className="h-1.5 w-1.5 rounded-full bg-foreground/20" />
      </div>
      <div className="space-y-2 p-3">
        <div className="h-3 w-1/2 rounded bg-foreground/20" />
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 rounded-lg bg-muted" />
          ))}
        </div>
        <div className="h-6 w-20 rounded-lg bg-brand-gradient" />
      </div>
    </div>
  );
}

function MockBuild() {
  const lines: Array<[number, string]> = [
    [42, "bg-primary/60"],
    [66, "bg-secondary/70"],
    [54, "bg-primary-glow/60"],
    [74, "bg-primary/60"],
  ];
  return (
    <div className="w-full rounded-xl border border-border bg-foreground/[0.03] p-3">
      <div className="mb-2 flex gap-1">
        <span className="h-2 w-2 rounded-full bg-destructive/60" />
        <span className="h-2 w-2 rounded-full bg-warning/70" />
        <span className="h-2 w-2 rounded-full bg-success/70" />
      </div>
      {lines.map(([w, c], i) => (
        <div key={i} className="mb-1.5 flex items-center gap-2">
          <span className="w-3 text-right font-mono text-[9px] text-muted-foreground">{i + 1}</span>
          <span className={`h-2 rounded ${c}`} style={{ width: `${w}%` }} />
        </div>
      ))}
    </div>
  );
}

function MockTest() {
  return (
    <div className="w-full space-y-2">
      {["Unit tests", "Accessibility", "Load & speed"].map((t) => (
        <div key={t} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
          <span className="text-xs text-muted-foreground">{t}</span>
        </div>
      ))}
      <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2">
        <Bug className="h-4 w-4 shrink-0 text-destructive" />
        <span className="text-xs text-muted-foreground">1 issue — squashed</span>
      </div>
    </div>
  );
}

function MockLaunch() {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow">
        <Rocket className="h-8 w-8" />
      </div>
      <div className="flex items-center gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-2 w-2 rounded-full bg-primary" />
        ))}
        <span className="h-2 w-2 rounded-full bg-success" />
      </div>
      <div className="h-2 w-40 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-full bg-brand-gradient" />
      </div>
    </div>
  );
}

function MockSupport() {
  return (
    <div className="w-full space-y-2">
      <div className="max-w-[72%] rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-xs text-muted-foreground">
        Quick question about the dashboard…
      </div>
      <div className="ml-auto max-w-[72%] rounded-2xl rounded-br-sm bg-brand-gradient px-3 py-2 text-xs text-white">
        On it — fixed in 10 minutes 🎉
      </div>
      <div className="flex items-center gap-2 pt-1">
        <Headset className="h-4 w-4 text-primary-glow" />
        <span className="text-[11px] text-muted-foreground">Tekrem support · online</span>
      </div>
    </div>
  );
}

const STAGE_MOCKS: Record<string, ReactNode> = {
  Discovery: <MockDiscovery />,
  Design: <MockDesign />,
  Build: <MockBuild />,
  Test: <MockTest />,
  Launch: <MockLaunch />,
  Support: <MockSupport />,
};

const steps = [
  {
    icon: Compass,
    title: "Discovery",
    blurb: "We dig into the real problem, your users and what 'done' looks like — before a line of code.",
    detail: "A short, sharp kick-off: goals, constraints and success metrics on one page, so everyone's building the same thing.",
  },
  {
    icon: PenTool,
    title: "Design",
    blurb: "Wireframes and a clickable prototype you can poke at — no surprises at the end.",
    detail: "You see and feel the product early. We iterate on the shape together while it's still cheap to change.",
  },
  {
    icon: Code2,
    title: "Build",
    blurb: "We ship in small slices you can see every week — not one big reveal at the finish.",
    detail: "Working software, demoed weekly. You steer as it takes shape, and nothing festers in the dark.",
  },
  {
    icon: Bug,
    title: "Test",
    blurb: "We break it on purpose so your users don't have to find the sharp edges.",
    detail: "Automated checks plus real-world testing across devices — performance, security and the awkward edge cases.",
  },
  {
    icon: Rocket,
    title: "Launch",
    blurb: "Go-live with a calm checklist, not crossed fingers and a prayer.",
    detail: "A planned release, rollback ready, monitoring on. The quiet kind of launch — the good kind.",
  },
  {
    icon: Headset,
    title: "Support",
    blurb: "We stick around — fixes, tweaks and the occasional 2am save are part of the deal.",
    detail: "Go-live is the start, not the end. Clear support, sensible SLAs, and a human who still replies.",
  },
];

function ProcessSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = setInterval(() => setActive((i) => (i + 1) % steps.length), 3400);
    return () => clearInterval(id);
  }, [paused]);

  const fill = (active / (steps.length - 1)) * 100;

  return (
    <section id="process" className="border-t border-border bg-background py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <SectionHeader
            label="How we work"
            title="From napkin to launch — no mystery"
            desc="A simple, repeatable rhythm. You always know what's happening now and what's next."
          />
        </Reveal>

        <Reveal delay={80}>
          <div
            className="mt-14"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {/* Stepper */}
            <div className="relative">
              {/* track + fill (desktop) */}
              <div className="absolute left-0 right-0 top-6 hidden h-1 rounded-full bg-border md:block">
                <div
                  className="h-full rounded-full bg-brand-gradient transition-[width] duration-500 ease-out"
                  style={{ width: `${fill}%` }}
                />
              </div>

              <ol className="relative grid grid-cols-2 gap-6 sm:grid-cols-3 md:flex md:justify-between">
                {steps.map((s, i) => {
                  const done = i <= active;
                  const isActive = i === active;
                  return (
                    <li key={s.title} className="flex flex-col items-center md:w-0 md:flex-1">
                      <button
                        type="button"
                        onClick={() => setActive(i)}
                        aria-pressed={isActive}
                        className="flex flex-col items-center gap-2 focus:outline-none"
                      >
                        <span
                          className={`grid h-12 w-12 place-items-center rounded-2xl border transition-all duration-300 ${
                            done
                              ? "border-transparent bg-brand-gradient text-white shadow-glow"
                              : "border-border bg-card text-muted-foreground"
                          } ${isActive ? "scale-110" : ""}`}
                        >
                          <s.icon className="h-5 w-5" />
                        </span>
                        <span
                          className={`text-xs font-semibold transition-colors ${
                            isActive ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {s.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Active stage detail */}
            <div className="mt-10 grid items-center gap-8 rounded-3xl border border-border bg-card p-8 shadow-elegant md:grid-cols-2 md:p-10">
              <div key={active} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                  Step {active + 1} of {steps.length}
                </span>
                <h3 className="mt-4 font-display text-3xl font-bold tracking-tight">
                  {steps[active].title}
                </h3>
                <p className="mt-3 text-lg text-muted-foreground">{steps[active].blurb}</p>
                <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                  {steps[active].detail}
                </p>
              </div>

              {/* Illustrative mock of the active stage */}
              <div className="relative">
                <div className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-primary/10 blur-2xl" />
                <div
                  key={active}
                  className="relative flex min-h-[220px] items-center justify-center rounded-2xl border border-border bg-background p-6 shadow-elegant animate-in fade-in zoom-in-95 duration-500"
                >
                  {STAGE_MOCKS[steps[active].title]}
                </div>
              </div>
            </div>

            {/* Progress dots / play hint */}
            <div className="mt-6 flex items-center justify-center gap-2">
              {steps.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Go to ${s.title}`}
                  onClick={() => setActive(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === active ? "w-8 bg-brand-gradient" : "w-2 bg-border hover:bg-muted-foreground/40"
                  }`}
                />
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function SectionHeader({
  label,
  title,
  desc,
}: {
  label: string;
  title: ReactNode;
  desc?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary-glow">
        {label}
      </p>
      <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
        {title}
      </h2>
      {desc && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{desc}</p>}
    </div>
  );
}

function Hero() {
  const words = ["software", "websites", "brands", "systems"];
  const [wi, setWi] = useState(0);
  const [animate, setAnimate] = useState(true);
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setAnimate(false);
    }
    const id = setInterval(() => setWi((i) => (i + 1) % words.length), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-border bg-background">
      <div className="pointer-events-none absolute inset-0 opacity-60" style={dotGrid} />
      <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-20 lg:pt-28">
        <Reveal>
          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            <span className="h-px w-10 bg-foreground/30" />
            Software studio — Lusaka, Zambia
          </div>
        </Reveal>

        <Reveal delay={60}>
          <h1 className="mt-8 max-w-5xl font-display text-6xl font-extrabold leading-[0.92] tracking-tight sm:text-7xl lg:text-[5.5rem]">
            We build the{" "}
            <span className="relative inline-block whitespace-nowrap">
              <span
                key={wi}
                className={`inline-block bg-brand-gradient bg-clip-text text-transparent ${
                  animate ? "animate-in fade-in slide-in-from-bottom-2 duration-500" : ""
                }`}
              >
                {words[wi]}
              </span>
              <span className="absolute -bottom-1 left-0 h-[6px] w-full rounded-full bg-brand-gradient opacity-80" />
            </span>{" "}
            that make your business hum.
          </h1>
        </Reveal>

        <Reveal delay={130}>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            Minus the jargon, plus a little bit of fun. From a landing page to a whole ERP —
            picked simple and built like it's ours.
          </p>
        </Reveal>

        <Reveal delay={200}>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/auth">
              <Button
                size="lg"
                className="group h-13 gap-2 rounded-xl bg-brand-gradient px-7 text-base font-semibold text-white shadow-glow"
              >
                Kick the tyres — free trial
                <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </Link>
            <a href="https://tekreminnovations.com" target="_blank" rel="noreferrer">
              <Button
                size="lg"
                variant="outline"
                className="h-13 gap-2 rounded-xl border-border bg-card px-7 text-base font-semibold"
              >
                <MessageCircle className="h-5 w-5" />
                Tell us your idea
              </Button>
            </a>
          </div>
        </Reveal>

        <Reveal delay={260}>
          <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {["No lock-in", "Plain language", "Humans who reply"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-glow" />
                {t}
              </li>
            ))}
          </ul>
        </Reveal>

      </div>
    </section>
  );
}

function ServicesList() {
  return (
    <section id="services" className="border-t border-border bg-background py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary-glow">
              What we make
            </p>
            <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
              A little bit of everything — done properly
            </h2>
          </div>
        </Reveal>

        <div className="mt-12 border-t border-border">
          {services.map((s, i) => (
            <Reveal key={s.title} delay={(i % 2) * 70}>
              <div className="group grid grid-cols-[2.5rem_1fr] items-start gap-5 border-b border-border py-7 transition-colors hover:bg-card/60 sm:grid-cols-[4rem_1fr_auto] sm:items-center sm:gap-6">
                <span className="font-display text-2xl font-bold tabular-nums text-muted-foreground/40 transition-colors group-hover:text-primary-glow sm:text-3xl">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-[1.75rem]">
                    <s.icon className="h-5 w-5 text-primary-glow" />
                    {s.title}
                  </h3>
                  <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                    {s.desc}
                  </p>
                </div>
                <ArrowUpRight className="col-start-2 hidden h-6 w-6 text-muted-foreground transition-all duration-300 group-hover:translate-x-1 group-hover:text-foreground sm:col-auto sm:block" />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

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
            <a href="#process" className={navCls}>
              How we work
            </a>
            <a href="#why" className={navCls}>
              Why Tekrem
            </a>
            <a href="#faq" className={navCls}>
              FAQ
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
      <Hero />

      {/* Services */}
      <ServicesList />
      {/* How we work — animated process */}
      <ProcessSection />

      {/* Why Tekrem */}
      <section id="why" className="relative overflow-hidden border-t border-border bg-muted/40 py-24">
        <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-secondary/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6">
          <Reveal>
            <SectionHeader
              label="Why Tekrem"
              title="We're the good kind of nerds"
              desc="Equal parts craft and common sense. We sweat the details so you never have to learn what a 'webhook' is."
            />
          </Reveal>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {why.map((w, i) => (
              <Reveal key={w.title} delay={i * 90}>
                <div className="group relative h-full overflow-hidden rounded-2xl border border-border bg-card p-8 transition-colors duration-300 hover:border-primary-glow/60">
                  <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-brand-gradient transition-transform duration-300 group-hover:scale-x-100" />
                  <w.icon className="h-8 w-8 text-primary-glow" />
                  <h3 className="mt-5 text-xl font-semibold">{w.title}</h3>
                  <p className="mb-5 mt-2 text-[15px] leading-relaxed text-muted-foreground">{w.desc}</p>
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary-glow">
                    <Sparkles className="h-3.5 w-3.5" />
                    {w.tag}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={120}>
            <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
              {promises.map((p) => (
                <div key={p.label} className="bg-card p-6 text-center">
                  <div className="font-display text-2xl font-bold text-foreground">{p.value}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{p.label}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-border bg-background py-24">
        <div className="mx-auto max-w-3xl px-6">
          <Reveal>
            <SectionHeader
              label="Good questions"
              title="The things people usually ask"
              desc="Can't find it here? There's a support button in the corner — a real human answers."
            />
          </Reveal>

          <div className="mt-12 space-y-3">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={(i % 3) * 70}>
                <details className="group rounded-2xl border border-border bg-card px-6 shadow-elegant open:shadow-glow">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180" />
                  </summary>
                  <p className="pb-6 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA — dark, mako-style */}
      <section id="contact" className="bg-background px-6 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-foreground px-6 py-20 text-center text-background shadow-glow">
          <div className="pointer-events-none absolute inset-0 opacity-50" style={dotGrid} />
          <div className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-80 w-80 rounded-full bg-secondary/30 blur-3xl" />

          <div className="relative mx-auto max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary-glow">
              Say hello
            </p>
            <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
              Got a half-baked idea?{" "}
              <span className="text-gradient-brand">Perfect.</span>
            </h2>
            <p className="mt-5 text-lg text-background/70">
              Bring us the napkin sketch, the "wouldn't it be cool if…", the thing
              you've been putting off. We'll figure out the rest together.
            </p>

            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <a href="https://tekreminnovations.com" target="_blank" rel="noreferrer">
                <Button
                  size="lg"
                  className="group h-13 gap-2 rounded-xl bg-brand-gradient px-8 text-base font-semibold text-white shadow-glow"
                >
                  Start something with us
                  <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
                </Button>
              </a>
              <Link to="/auth">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-13 gap-2 rounded-xl border-white/25 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 hover:text-white"
                >
                  Staff sign in
                </Button>
              </Link>
            </div>

            <p className="mt-10 text-sm text-background/55">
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
