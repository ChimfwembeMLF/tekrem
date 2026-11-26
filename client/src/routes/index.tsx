import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Code2,
  Boxes,
  Globe,
  Cloud,
  ShieldCheck,
  Headset,
  Palette,
  Printer,
  CheckCircle2,
} from "lucide-react";
import logo from "@/assets/tekrem-logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tekrem Innovation Solutions — Software, IT, Creative & Print" },
      {
        name: "description",
        content:
          "Tekrem Innovation Solutions delivers software, ERP, websites and apps, cloud, cybersecurity, managed IT support, branding and print from Lusaka, Zambia.",
      },
      { property: "og:title", content: "Tekrem Innovation Solutions" },
      {
        property: "og:description",
        content: "Software, ERP, cloud, cybersecurity, managed support, creative and print — one partner.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const services = [
  { icon: Code2, title: "Software Development", desc: "Custom business systems, integrations and APIs." },
  { icon: Boxes, title: "ERP Solutions", desc: "Implementation, migration, training and support." },
  { icon: Globe, title: "Websites & Apps", desc: "Web platforms, e-commerce and mobile applications." },
  { icon: Cloud, title: "Cloud & Infrastructure", desc: "Networks, servers, hosting and cloud migration." },
  { icon: ShieldCheck, title: "Cybersecurity", desc: "Assessments, hardening, compliance and monitoring." },
  { icon: Headset, title: "Managed IT Support", desc: "Helpdesk, SLAs, maintenance and asset care." },
  { icon: Palette, title: "Creative & Branding", desc: "Identity systems, design and digital content." },
  { icon: Printer, title: "Print & Production", desc: "Large-format, signage, packaging and merchandise." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center">
            <img src={logo} alt="Tekrem Innovation Solutions" className="h-9 w-auto" />
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#services" className="text-sm text-muted-foreground hover:text-foreground">Services</a>
            <a href="#platform" className="text-sm text-muted-foreground hover:text-foreground">Platform</a>
            <a href="#contact" className="text-sm text-muted-foreground hover:text-foreground">Contact</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost" size="sm">Sign in</Button></Link>
            <Link to="/auth"><Button size="sm">Open Tekrem ERP</Button></Link>
          </div>
        </div>
      </header>

      <section className="bg-hero relative overflow-hidden">
        <div className="mx-auto max-w-5xl px-6 pt-24 pb-28 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-secondary-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-gradient" />
            Innovation · Creativity · Value
          </div>
          <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight text-primary md:text-7xl">
            Technology that moves <br />
            <span className="text-gradient-brand">your business forward.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Tekrem Innovation Solutions builds software, implements ERP, runs infrastructure,
            secures systems, supports teams — and still designs and prints the brands behind them.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a href="#contact">
              <Button size="lg" className="gap-2">Start a project <ArrowRight className="h-4 w-4" /></Button>
            </a>
            <a href="#services"><Button size="lg" variant="outline">Explore services</Button></a>
          </div>
        </div>
      </section>

      <section id="services" className="border-t border-border/60 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-14 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-primary-glow">Services</span>
            <h2 className="mt-3 text-4xl font-bold tracking-tight text-primary md:text-5xl">
              One partner for technology and brand.
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s) => (
              <div key={s.title} className="group rounded-xl border border-border bg-card p-6 shadow-elegant transition-transform hover:-translate-y-1">
                <div className="grid h-11 w-11 place-items-center rounded-lg bg-brand-gradient text-primary-foreground">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-primary">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="platform" className="border-t border-border/60 bg-secondary/50 py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-primary-glow">Tekrem ERP</span>
            <h2 className="mt-3 text-4xl font-bold tracking-tight text-primary md:text-5xl">
              How we run every engagement.
            </h2>
            <p className="mt-6 text-lg text-muted-foreground">
              Our internal operating system connects clients, projects, delivery, production,
              inventory and finance — so every commitment is tracked from quote to handover.
            </p>
          </div>
          <ul className="space-y-3">
            {[
              "CRM, leads, quotations and client accounts",
              "Projects across software, infrastructure, security, support, creative and print",
              "Tasks, approvals and design workflows",
              "Production, machines, inventory and procurement",
              "Invoicing, payments and role-based notifications",
            ].map((f) => (
              <li key={f} className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary-glow" />
                <span className="text-sm">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contact" className="border-t border-border/60 py-24">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-4xl font-bold tracking-tight text-primary md:text-5xl">Let's build what's next.</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Tell us about your project and our team will get back to you.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="https://tekreminnovations.com" target="_blank" rel="noreferrer">
              <Button size="lg">Contact Tekrem</Button>
            </a>
            <Link to="/auth"><Button size="lg" variant="outline">Staff sign in</Button></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Tekrem Innovation Solutions. All rights reserved.</span>
          <span className="font-mono text-xs uppercase tracking-widest">Lusaka · Zambia</span>
        </div>
      </footer>
    </div>
  );
}
