import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Check,
  Globe,
  Smartphone,
  Zap,
  Cloud,
  BarChart3,
  ShieldCheck,
  Users,
  MessageCircle,
  Play,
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
        content:
          "Software, ERP, cloud, cybersecurity, managed support, creative and print — one partner.",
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
  cardBg: string;
  iconBg: string;
  accent: string;
};

const services: Service[] = [
  {
    icon: Globe,
    title: "Web Development",
    desc: "Custom websites and web applications tailored to your business needs, from simple brochure sites to complex enterprise platforms.",
    cardBg: "from-blue-50 to-indigo-100",
    iconBg: "from-blue-500 to-blue-600",
    accent: "text-blue-600",
  },
  {
    icon: Smartphone,
    title: "Mobile Apps",
    desc: "Native and cross-platform mobile applications for iOS and Android that help you reach customers wherever they are.",
    cardBg: "from-green-50 to-emerald-100",
    iconBg: "from-green-500 to-green-600",
    accent: "text-green-600",
  },
  {
    icon: Zap,
    title: "AI Solutions",
    desc: "Leverage the power of artificial intelligence to automate processes, enhance customer experiences, and gain competitive advantages.",
    cardBg: "from-purple-50 to-violet-100",
    iconBg: "from-purple-500 to-purple-600",
    accent: "text-purple-600",
  },
  {
    icon: Cloud,
    title: "Cloud Infrastructure",
    desc: "Scalable cloud solutions that grow with your business, ensuring reliability, security, and optimal performance.",
    cardBg: "from-cyan-50 to-sky-100",
    iconBg: "from-cyan-500 to-cyan-600",
    accent: "text-cyan-600",
  },
  {
    icon: BarChart3,
    title: "Data Analytics",
    desc: "Turn your data into actionable insights with our analytics solutions, helping you make informed business decisions.",
    cardBg: "from-orange-50 to-red-100",
    iconBg: "from-orange-500 to-orange-600",
    accent: "text-orange-600",
  },
  {
    icon: ShieldCheck,
    title: "Cybersecurity",
    desc: "Protect your digital assets with comprehensive security solutions designed to keep your business safe from threats.",
    cardBg: "from-red-50 to-pink-100",
    iconBg: "from-red-500 to-red-600",
    accent: "text-red-600",
  },
];

const whyChooseUs = [
  {
    icon: ShieldCheck,
    title: "Proven Expertise",
    desc: "Our team brings years of experience across various industries and technologies, ensuring high-quality solutions that exceed expectations.",
    iconBg: "from-blue-500 to-blue-600",
    bar: "from-blue-500 to-blue-600",
    barWidth: "w-5/6",
    accent: "text-blue-600",
    label: "10+ Years",
  },
  {
    icon: Zap,
    title: "Innovative Solutions",
    desc: "We stay at the forefront of technology trends to deliver cutting-edge solutions that give you a competitive edge.",
    iconBg: "from-purple-500 to-purple-600",
    bar: "from-purple-500 to-purple-600",
    barWidth: "w-full",
    accent: "text-purple-600",
    label: "Latest Tech",
  },
  {
    icon: Users,
    title: "Client-Focused Approach",
    desc: "We prioritize understanding your business needs and goals to deliver tailored solutions that drive real value.",
    iconBg: "from-green-500 to-green-600",
    bar: "from-green-500 to-green-600",
    barWidth: "w-[98%]",
    accent: "text-green-600",
    label: "98% Satisfaction",
  },
];

const stats = [
  { value: "24/7", label: "Support Available", color: "text-blue-600" },
  { value: "99.9%", label: "Uptime Guarantee", color: "text-green-600" },
  { value: "ISO", label: "Certified Security", color: "text-purple-600" },
  { value: "100+", label: "Happy Clients", color: "text-orange-600" },
];

const navCls =
  "text-sm font-medium text-muted-foreground transition-colors hover:text-primary";

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Frosted header */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center">
            <img
              src={logo}
              alt="Tekrem Innovation Solutions"
              className="h-9 w-auto"
            />
          </Link>
          <nav className="hidden items-center gap-10 md:flex">
            <a href="#services" className={navCls}>
              Services
            </a>
            <a href="#why" className={navCls}>
              Why us
            </a>
            <a href="#contact" className={navCls}>
              Contact
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="rounded-xl">
                Sign in
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" className="rounded-xl">
                Open Tekrem
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero — background image, gradient overlay, wave dividers */}
      <section className="relative flex min-h-screen items-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('/assets/illustrations/tekrem-hero-section-image.jpeg')",
            backgroundRepeat: "no-repeat",
          }}
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-black/90 via-black/50 to-transparent" />

        <div className="relative z-10 container mx-auto px-6 pb-16 pt-24">
          <div className="lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-6">
              <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                <span className="block">Technology Solutions for</span>
                <span className="block">Modern Businesses</span>
              </h1>

              <p className="mt-6 max-w-2xl text-xl tracking-tight text-white">
                Tekrem Innovation Solutions provides technology solutions to help
                businesses thrive in the digital age.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-4 text-lg text-white">
                <div className="flex items-center gap-1">
                  <Check className="h-4 text-green-400" />
                  24/7 Support
                </div>
                <div className="flex items-center gap-1">
                  <Check className="h-4 text-green-400" />
                  Secure &amp; Compliant
                </div>
                <div className="flex items-center gap-1">
                  <Check className="h-4 text-green-400" />
                  Scalable Solutions
                </div>
              </div>

              <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                <Link to="/auth">
                  <Button
                    size="lg"
                    className="h-14 gap-2 rounded-xl bg-brand-gradient px-8 text-base font-semibold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-xl"
                  >
                    Start free ERP trial
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <a
                  href="https://tekreminnovations.com"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-14 gap-2 rounded-xl border-border bg-white px-8 text-base font-semibold text-foreground shadow-lg transition-all duration-300 hover:scale-105 hover:bg-muted hover:shadow-xl"
                  >
                    <MessageCircle className="h-5 w-5" />
                    Talk to us
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Wave dividers */}
        <div className="hidden md:block">
          <div className="absolute bottom-2 left-0 w-full overflow-hidden leading-none">
            <svg
              viewBox="0 0 1440 350"
              height="350"
              className="h-[350px] w-full"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient
                  id="waveGradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop
                    offset="0%"
                    className="text-secondary"
                    stopColor="currentColor"
                  />
                  <stop
                    offset="100%"
                    className="text-primary"
                    stopColor="currentColor"
                  />
                </linearGradient>
              </defs>
              <path
                fill="url(#waveGradient)"
                className="text-secondary"
                d="M0,200 C580,550 960,5 1440,200 L1440,350 L0,550 Z"
              />
            </svg>
          </div>

          <div className="absolute bottom-0 left-0 z-0 w-full overflow-hidden leading-none">
            <svg
              viewBox="0 0 1440 350"
              height="350"
              className="h-[350px] w-full"
              preserveAspectRatio="none"
            >
              <path
                fill="currentColor"
                className="text-background"
                d="M0,200 C480,550 960,5 1440,200 L1440,350 L0,550 Z"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Services Overview */}
      <section id="services" className="bg-background py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-base font-semibold uppercase tracking-wide text-primary-glow">
              Our Services
            </h2>
            <p className="mb-6 font-display text-4xl font-bold text-foreground md:text-5xl">
              Comprehensive Technology Solutions
            </p>
            <p className="mx-auto max-w-3xl text-xl text-muted-foreground">
              From web development to AI solutions, we provide end-to-end
              technology services
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <div
                key={s.title}
                className={`group relative rounded-2xl border border-border/50 bg-gradient-to-br ${s.cardBg} p-8 transition-all duration-300 hover:shadow-2xl`}
              >
                <div className="relative">
                  <div
                    className={`mb-6 flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br ${s.iconBg} transition-transform duration-300 group-hover:scale-110`}
                  >
                    <s.icon className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="mb-4 text-2xl font-bold text-gray-900">
                    {s.title}
                  </h3>
                  <p className="mb-6 text-gray-600">{s.desc}</p>
                  <div
                    className={`flex items-center font-semibold ${s.accent} transition-transform duration-300 group-hover:translate-x-2`}
                  >
                    Learn More
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <a href="#contact">
              <Button
                size="lg"
                className="h-14 gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-8 text-base font-semibold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:from-blue-700 hover:to-purple-700 hover:shadow-xl"
              >
                View All Services
                <ArrowRight className="h-5 w-5" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Why Choose Us + stats */}
      <section
        id="why"
        className="relative overflow-hidden bg-gradient-to-br from-slate-50 to-white py-20"
      >
        <div className="absolute left-10 top-20 h-32 w-32 animate-pulse rounded-full bg-gradient-to-br from-blue-400/20 to-purple-400/20 blur-xl" />
        <div className="absolute bottom-20 right-10 h-40 w-40 animate-pulse rounded-full bg-gradient-to-br from-pink-400/20 to-purple-400/20 blur-xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-base font-semibold uppercase tracking-wide text-primary-glow">
              Why Choose Us
            </h2>
            <p className="mb-6 font-display text-4xl font-bold text-foreground md:text-5xl">
              Your Trusted Technology Partner
            </p>
            <p className="mx-auto max-w-3xl text-xl text-muted-foreground">
              We combine technical expertise with business acumen to deliver
              solutions that drive real results.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {whyChooseUs.map((w) => (
              <div
                key={w.title}
                className="group relative rounded-2xl border border-border/50 bg-card p-8 shadow-lg transition-all duration-300 hover:shadow-2xl"
              >
                <div
                  className={`mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br ${w.iconBg} shadow-lg transition-transform duration-300 group-hover:scale-110`}
                >
                  <w.icon className="h-10 w-10 text-white" />
                </div>
                <h3 className="mb-4 text-2xl font-bold text-gray-900">
                  {w.title}
                </h3>
                <p className="mb-6 leading-relaxed text-gray-600">{w.desc}</p>
                <div className={`flex items-center font-medium ${w.accent}`}>
                  <span className="mr-2">{w.label}</span>
                  <div className="h-2 flex-1 rounded-full bg-gray-200">
                    <div
                      className={`h-2 rounded-full bg-gradient-to-r ${w.bar} ${w.barWidth}`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((st) => (
              <div key={st.label} className="text-center">
                <div className={`mb-2 text-3xl font-bold ${st.color}`}>
                  {st.value}
                </div>
                <div className="text-muted-foreground">{st.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dark gradient CTA */}
      <section
        id="contact"
        className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 py-20"
      >
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute left-10 top-10 h-32 w-32 animate-pulse rounded-full bg-gradient-to-br from-blue-400/30 to-purple-400/30 blur-xl" />
        <div className="absolute bottom-10 right-10 h-40 w-40 animate-pulse rounded-full bg-gradient-to-br from-pink-400/30 to-purple-400/30 blur-xl" />

        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-6 font-display text-4xl font-bold text-white md:text-5xl">
              Ready to Transform Your Business?
            </h2>
            <p className="mb-12 text-xl text-gray-300">
              Join hundreds of satisfied clients who have transformed their
              operations with our technology solutions. Get started with a free
              consultation today.
            </p>

            <div className="flex flex-col justify-center gap-6 sm:flex-row">
              <a
                href="https://tekreminnovations.com"
                target="_blank"
                rel="noreferrer"
              >
                <Button
                  size="lg"
                  className="h-14 gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-10 text-base font-semibold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:from-blue-600 hover:to-purple-700 hover:shadow-2xl"
                >
                  Start Your Project
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </a>
              <Link to="/auth">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-14 gap-2 rounded-xl border-white/20 bg-white/10 px-10 text-base font-semibold text-white backdrop-blur transition-all duration-300 hover:bg-white/20 hover:text-white"
                >
                  <Play className="h-5 w-5" />
                  Staff sign in
                </Button>
              </Link>
            </div>

            <div className="mt-12 border-t border-white/20 pt-8">
              <p className="mb-4 text-sm text-gray-300">
                Trusted by leading organizations
              </p>
              <div className="flex items-center justify-center space-x-8 opacity-60">
                <div className="font-semibold text-white">Enterprise Security</div>
                <div className="font-semibold text-white">99.9% Uptime</div>
                <div className="font-semibold text-white">24/7 Support</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1B1B1B] py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <img src={logo} alt="Tekrem" className="h-8 w-auto brightness-0 invert" />
          <span className="text-sm text-white/60">
            © {new Date().getFullYear()} Tekrem Innovation Solutions. All rights
            reserved.
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-white/45">
            Lusaka · Zambia
          </span>
        </div>
      </footer>
    </div>
  );
}
