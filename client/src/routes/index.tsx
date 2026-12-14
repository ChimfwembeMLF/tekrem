import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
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

const navCls = "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";

// Subtle dotted-grid texture.
const dotGrid: React.CSSProperties = {
  backgroundImage: "radial-gradient(circle, rgba(13,58,105,0.07) 1px, transparent 1px)",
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

/**
 * Flat-illustration scenes for each stage of the process (brand palette #e394af → #0d3a69).
 * Hand-built SVGs so they stay crisp, themeable and dependency-free.
 */
const illoClass = "h-auto w-full max-w-[17rem]";

function MockDiscovery() {
  return (
    <svg
      viewBox="0 0 240 170"
      className={illoClass}
      role="img"
      aria-label="Discovery — research and requirements"
    >
      <defs>
        <linearGradient id="disc-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e394af" />
          <stop offset="1" stopColor="#0d3a69" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="240" height="170" rx="16" fill="#f1f5f9" />
      {/* document */}
      <rect x="20" y="22" width="132" height="128" rx="10" fill="#ffffff" stroke="#e2e8f0" />
      <rect x="34" y="38" width="58" height="9" rx="4.5" fill="#0d3a69" />
      <rect x="34" y="60" width="104" height="6" rx="3" fill="#e2e8f0" />
      <rect x="34" y="74" width="88" height="6" rx="3" fill="#e2e8f0" />
      <rect x="34" y="96" width="78" height="9" rx="4.5" fill="#e394af" opacity="0.55" />
      <rect x="34" y="114" width="104" height="6" rx="3" fill="#e2e8f0" />
      <rect x="34" y="128" width="64" height="6" rx="3" fill="#e2e8f0" />
      {/* sticky note */}
      <g transform="rotate(9 182 46)">
        <rect x="158" y="24" width="48" height="44" rx="4" fill="#fde68a" stroke="#f1d27a" />
        <rect x="166" y="37" width="30" height="4" rx="2" fill="#0d3a69" opacity="0.4" />
        <rect x="166" y="47" width="22" height="4" rx="2" fill="#0d3a69" opacity="0.3" />
      </g>
      {/* lightbulb idea */}
      <g transform="translate(186 86)">
        <circle cx="18" cy="18" r="18" fill="url(#disc-g)" />
        <path d="M18 7a8 8 0 0 1 5 14v3h-10v-3a8 8 0 0 1 5-14z" fill="#ffffff" />
        <rect x="14" y="25" width="8" height="3" rx="1.5" fill="#ffffff" />
      </g>
      {/* magnifier */}
      <g transform="translate(92 80)">
        <circle
          cx="30"
          cy="30"
          r="28"
          fill="#ffffff"
          fillOpacity="0.55"
          stroke="#0d3a69"
          strokeWidth="5"
        />
        <circle cx="30" cy="30" r="28" fill="url(#disc-g)" opacity="0.14" />
        <line
          x1="50"
          y1="50"
          x2="72"
          y2="72"
          stroke="#0d3a69"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function MockDesign() {
  return (
    <svg
      viewBox="0 0 240 170"
      className={illoClass}
      role="img"
      aria-label="Design — wireframes and prototype"
    >
      <defs>
        <linearGradient id="des-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e394af" />
          <stop offset="1" stopColor="#0d3a69" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="240" height="170" rx="16" fill="#f1f5f9" />
      {/* artboard window */}
      <rect x="18" y="22" width="166" height="126" rx="10" fill="#ffffff" stroke="#e2e8f0" />
      <circle cx="31" cy="35" r="3.2" fill="#e394af" />
      <circle cx="41" cy="35" r="3.2" fill="#fbbf24" />
      <circle cx="51" cy="35" r="3.2" fill="#34d399" />
      <line x1="18" y1="47" x2="184" y2="47" stroke="#e2e8f0" />
      <rect x="30" y="58" width="96" height="28" rx="6" fill="url(#des-g)" opacity="0.9" />
      <rect x="134" y="58" width="38" height="28" rx="6" fill="#eef2f7" />
      <rect x="30" y="96" width="44" height="40" rx="6" fill="#eef2f7" />
      <rect x="82" y="96" width="44" height="40" rx="6" fill="#eef2f7" />
      <rect x="134" y="96" width="38" height="40" rx="6" fill="#eef2f7" />
      {/* colour swatches */}
      <g transform="translate(204 40)">
        <circle cx="0" cy="0" r="9" fill="#0d3a69" />
        <circle cx="0" cy="24" r="9" fill="#2563eb" />
        <circle cx="0" cy="48" r="9" fill="#e394af" />
        <circle cx="0" cy="72" r="9" fill="#fbbf24" />
      </g>
      {/* pen tool */}
      <g transform="rotate(32 150 126)">
        <rect x="144" y="92" width="13" height="48" rx="6.5" fill="url(#des-g)" />
        <rect x="144" y="92" width="13" height="11" rx="5" fill="#0d3a69" />
        <polygon points="144,140 157,140 150.5,158" fill="#0d3a69" />
      </g>
    </svg>
  );
}

function MockBuild() {
  return (
    <svg
      viewBox="0 0 240 170"
      className={illoClass}
      role="img"
      aria-label="Build — code shipped in weekly slices"
    >
      <rect x="0" y="0" width="240" height="170" rx="16" fill="#f1f5f9" />
      {/* editor window */}
      <rect x="16" y="20" width="208" height="130" rx="12" fill="#0d3a69" />
      <circle cx="32" cy="36" r="4" fill="#e394af" />
      <circle cx="46" cy="36" r="4" fill="#fbbf24" />
      <circle cx="60" cy="36" r="4" fill="#34d399" />
      <rect x="16" y="50" width="38" height="100" fill="#0a2f55" />
      {/* file tabs on sidebar */}
      <rect x="26" y="62" width="18" height="5" rx="2.5" fill="#ffffff" opacity="0.35" />
      <rect x="26" y="74" width="14" height="5" rx="2.5" fill="#ffffff" opacity="0.2" />
      <rect x="26" y="86" width="16" height="5" rx="2.5" fill="#ffffff" opacity="0.2" />
      {/* code lines with syntax colours */}
      <g>
        <rect x="66" y="60" width="26" height="6" rx="3" fill="#e394af" />
        <rect x="98" y="60" width="34" height="6" rx="3" fill="#93c5fd" />
        <rect x="138" y="60" width="20" height="6" rx="3" fill="#ffffff" opacity="0.5" />
        <rect x="78" y="76" width="22" height="6" rx="3" fill="#c4b5fd" />
        <rect x="106" y="76" width="44" height="6" rx="3" fill="#fcd34d" />
        <rect x="66" y="92" width="18" height="6" rx="3" fill="#e394af" />
        <rect x="90" y="92" width="48" height="6" rx="3" fill="#93c5fd" />
        <rect x="90" y="108" width="58" height="6" rx="3" fill="#fcd34d" />
        <rect x="66" y="124" width="28" height="6" rx="3" fill="#c4b5fd" />
        <rect x="100" y="124" width="22" height="6" rx="3" fill="#ffffff" opacity="0.5" />
        {/* caret */}
        <rect x="126" y="122" width="2.5" height="10" rx="1" fill="#e394af" />
      </g>
    </svg>
  );
}

function MockTest() {
  return (
    <svg
      viewBox="0 0 240 170"
      className={illoClass}
      role="img"
      aria-label="Test — automated checks and bug fixes"
    >
      <defs>
        <linearGradient id="test-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e394af" />
          <stop offset="1" stopColor="#0d3a69" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="240" height="170" rx="16" fill="#f1f5f9" />
      {/* clipboard */}
      <rect x="28" y="26" width="128" height="124" rx="10" fill="#ffffff" stroke="#e2e8f0" />
      <rect x="68" y="18" width="48" height="16" rx="5" fill="#0d3a69" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${48 + i * 26})`}>
          <circle cx="48" cy="0" r="9" fill="#34d399" />
          <path
            d="M44 0l3 3 5-6"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="64" y="-3" width="76" height="6" rx="3" fill="#e2e8f0" />
        </g>
      ))}
      {/* failing row */}
      <g transform="translate(0 126)">
        <circle cx="48" cy="0" r="9" fill="#ef4444" />
        <path d="M45 -3l6 6M51 -3l-6 6" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <rect x="64" y="-3" width="56" height="6" rx="3" fill="#fecaca" />
      </g>
      {/* shield check */}
      <g transform="translate(176 28)">
        <path d="M22 0l22 8v14c0 16-12 26-22 30-10-4-22-14-22-30V8z" fill="url(#test-g)" />
        <path
          d="M12 22l7 7 13-15"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* bug */}
      <g transform="translate(176 104)">
        <line
          x1="2"
          y1="6"
          x2="-8"
          y2="0"
          stroke="#0d3a69"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1="2"
          y1="16"
          x2="-8"
          y2="18"
          stroke="#0d3a69"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1="2"
          y1="26"
          x2="-8"
          y2="34"
          stroke="#0d3a69"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1="26"
          y1="6"
          x2="36"
          y2="0"
          stroke="#0d3a69"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1="26"
          y1="16"
          x2="36"
          y2="18"
          stroke="#0d3a69"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1="26"
          y1="26"
          x2="36"
          y2="34"
          stroke="#0d3a69"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <ellipse cx="14" cy="18" rx="13" ry="16" fill="#0d3a69" />
        <ellipse cx="14" cy="14" rx="9" ry="8" fill="#e394af" />
        <circle cx="11" cy="13" r="1.6" fill="#0d3a69" />
        <circle cx="17" cy="13" r="1.6" fill="#0d3a69" />
      </g>
    </svg>
  );
}

function MockLaunch() {
  return (
    <svg
      viewBox="0 0 240 170"
      className={illoClass}
      role="img"
      aria-label="Launch — a calm, monitored go-live"
    >
      <defs>
        <linearGradient id="launch-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e394af" />
          <stop offset="1" stopColor="#0d3a69" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="240" height="170" rx="16" fill="#f1f5f9" />
      {/* stars */}
      {[
        [40, 40],
        [70, 24],
        [196, 100],
        [210, 52],
        [150, 30],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 2.4 : 1.6} fill="#0d3a69" opacity="0.35" />
      ))}
      {/* trajectory */}
      <path
        d="M34 150 Q 120 70 196 36"
        fill="none"
        stroke="#0d3a69"
        strokeWidth="3"
        strokeDasharray="1 9"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* clouds at base */}
      <ellipse cx="60" cy="150" rx="34" ry="12" fill="#ffffff" />
      <ellipse cx="92" cy="152" rx="24" ry="10" fill="#ffffff" />
      {/* rocket */}
      <g transform="rotate(42 150 92)">
        <path d="M150 48c16 10 22 30 22 52h-44c0-22 6-42 22-52z" fill="url(#launch-g)" />
        <circle cx="150" cy="84" r="9" fill="#ffffff" />
        <circle cx="150" cy="84" r="4.5" fill="#2563eb" />
        <path d="M128 100c-10 2-16 10-16 22 10-2 16-6 20-12z" fill="#e394af" />
        <path d="M172 100c10 2 16 10 16 22-10-2-16-6-20-12z" fill="#e394af" />
        <path d="M138 100h24l-4 14h-16z" fill="#0d3a69" />
        <path d="M142 114c0 10 4 18 8 24 4-6 8-14 8-24z" fill="#fbbf24" />
        <path d="M146 116c0 7 2 13 4 18 2-5 4-11 4-18z" fill="#f97316" />
      </g>
    </svg>
  );
}

function MockSupport() {
  return (
    <svg
      viewBox="0 0 240 170"
      className={illoClass}
      role="img"
      aria-label="Support — real people who reply"
    >
      <defs>
        <linearGradient id="sup-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e394af" />
          <stop offset="1" stopColor="#0d3a69" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="240" height="170" rx="16" fill="#f1f5f9" />
      {/* incoming bubble */}
      <g>
        <rect x="24" y="34" width="118" height="40" rx="12" fill="#ffffff" stroke="#e2e8f0" />
        <path d="M34 72l-2 12 14-10z" fill="#ffffff" stroke="#e2e8f0" />
        <rect x="36" y="46" width="74" height="6" rx="3" fill="#cbd5e1" />
        <rect x="36" y="58" width="50" height="6" rx="3" fill="#cbd5e1" />
      </g>
      {/* outgoing bubble */}
      <g>
        <rect x="88" y="92" width="128" height="44" rx="12" fill="url(#sup-g)" />
        <path d="M206 134l2 12-14-10z" fill="#0d3a69" />
        <rect x="100" y="106" width="88" height="6" rx="3" fill="#ffffff" opacity="0.9" />
        <rect x="100" y="118" width="60" height="6" rx="3" fill="#ffffff" opacity="0.7" />
      </g>
      {/* agent with headset */}
      <g transform="translate(176 24)">
        <circle cx="22" cy="24" r="22" fill="url(#sup-g)" />
        <circle cx="22" cy="19" r="9" fill="#ffffff" />
        <path d="M8 42c2-8 8-12 14-12s12 4 14 12z" fill="#ffffff" />
        <path d="M6 22a16 16 0 0 1 32 0" fill="none" stroke="#0d3a69" strokeWidth="3.5" />
        <rect x="2" y="21" width="7" height="12" rx="3.5" fill="#0d3a69" />
        <rect x="35" y="21" width="7" height="12" rx="3.5" fill="#0d3a69" />
        <circle cx="41" cy="40" r="5" fill="#34d399" stroke="#ffffff" strokeWidth="2" />
      </g>
    </svg>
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
    blurb:
      "We dig into the real problem, your users and what 'done' looks like — before a line of code.",
    detail:
      "A short, sharp kick-off: goals, constraints and success metrics on one page, so everyone's building the same thing.",
  },
  {
    icon: PenTool,
    title: "Design",
    blurb: "Wireframes and a clickable prototype you can poke at — no surprises at the end.",
    detail:
      "You see and feel the product early. We iterate on the shape together while it's still cheap to change.",
  },
  {
    icon: Code2,
    title: "Build",
    blurb: "We ship in small slices you can see every week — not one big reveal at the finish.",
    detail:
      "Working software, demoed weekly. You steer as it takes shape, and nothing festers in the dark.",
  },
  {
    icon: Bug,
    title: "Test",
    blurb: "We break it on purpose so your users don't have to find the sharp edges.",
    detail:
      "Automated checks plus real-world testing across devices — performance, security and the awkward edge cases.",
  },
  {
    icon: Rocket,
    title: "Launch",
    blurb: "Go-live with a calm checklist, not crossed fingers and a prayer.",
    detail:
      "A planned release, rollback ready, monitoring on. The quiet kind of launch — the good kind.",
  },
  {
    icon: Headset,
    title: "Support",
    blurb: "We stick around — fixes, tweaks and the occasional 2am save are part of the deal.",
    detail:
      "Go-live is the start, not the end. Clear support, sensible SLAs, and a human who still replies.",
  },
];

// Node positions along the desktop wave (percent of the SVG viewBox), alternating up/down.
const TL_UP = 30;
const TL_DOWN = 70;
const nodePoints = steps.map((_, i) => ({
  x: ((i + 0.5) / steps.length) * 100,
  y: i % 2 === 0 ? TL_UP : TL_DOWN,
}));
// Sample the brand gradient (#e394af → #0d3a69) at t∈[0,1] so a node's fill matches the
// wave's colour at that exact point — the line and nodes read as one seamless gradient.
function mixBrand(t: number): string {
  const from = [227, 148, 175];
  const to = [13, 58, 105];
  const c = from.map((ch, i) => Math.round(ch + (to[i] - ch) * Math.min(1, Math.max(0, t))));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

// Smooth S-curve through the points (horizontal tangents = gentle, "bouncing" wave).
const wavePath = nodePoints
  .map((p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = nodePoints[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
  })
  .join(" ");

/** A numbered, icon-filled timeline node (brand-gradient once reached). */
function StepNode({
  icon: Icon,
  index,
  done,
  isActive,
  color,
}: {
  icon: ComponentType<{ className?: string }>;
  index: number;
  done: boolean;
  isActive: boolean;
  /** Solid colour sampled from the brand gradient at this node's position. */
  color: string;
}) {
  return (
    <span className="relative shrink-0">
      <span
        className={`grid h-14 w-14 place-items-center rounded-full border transition-all duration-300 ${
          done
            ? "border-transparent text-white shadow-glow"
            : "border-border bg-card text-muted-foreground"
        } ${isActive ? "scale-110" : ""}`}
        style={done ? { backgroundColor: color } : undefined}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border border-border bg-background text-[10px] font-bold text-foreground">
        {index + 1}
      </span>
    </span>
  );
}

function StepLabel({ title, isActive }: { title: string; isActive: boolean }) {
  return (
    <span
      className={`max-w-28 text-center text-xs font-semibold leading-tight transition-colors ${
        isActive ? "text-foreground" : "text-muted-foreground"
      }`}
    >
      {title}
    </span>
  );
}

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
  const activeColor = mixBrand(nodePoints[active].x / 100);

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
            className="relative mt-14 overflow-hidden rounded-3xl border bg-card shadow-elegant transition-colors duration-500"
            style={{ borderColor: `color-mix(in srgb, ${activeColor} 40%, var(--border))` }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {/* full-flow gradient strip echoing the wave */}
            <span
              className="absolute inset-x-0 top-0 z-10 h-1"
              style={{ background: "linear-gradient(90deg, #e394af, #0d3a69)" }}
              aria-hidden="true"
            />

            {/* Timeline region */}
            <div className="relative border-b border-border px-6 pb-2 pt-12 md:px-10">
              {/* Curved wave timeline (desktop) */}
              <div className="relative hidden h-60 md:block">
                {/* wavy track + gradient progress that fills to the active step */}
                <svg
                  className="absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="process-wave" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#e394af" />
                      <stop offset="100%" stopColor="#0d3a69" />
                    </linearGradient>
                  </defs>
                  <path
                    d={wavePath}
                    fill="none"
                    strokeWidth={5}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    className="stroke-border"
                  />
                  <path
                    d={wavePath}
                    fill="none"
                    stroke="url(#process-wave)"
                    strokeWidth={6}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    pathLength={100}
                    strokeDasharray={100}
                    strokeDashoffset={100 - fill}
                    style={{ transition: "stroke-dashoffset 500ms ease-out" }}
                  />
                </svg>

                {/* nodes sitting on the wave */}
                {steps.map((s, i) => {
                  const up = i % 2 === 0;
                  const done = i <= active;
                  const isActive = i === active;
                  const pt = nodePoints[i];
                  return (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => setActive(i)}
                      aria-pressed={isActive}
                      className="absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                    >
                      <span className="relative block">
                        <StepNode
                          icon={s.icon}
                          index={i}
                          done={done}
                          isActive={isActive}
                          color={mixBrand(pt.x / 100)}
                        />
                        <span
                          className={`absolute left-1/2 w-max -translate-x-1/2 ${
                            up ? "bottom-full mb-3" : "top-full mt-3"
                          }`}
                        >
                          <StepLabel title={s.title} isActive={isActive} />
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Vertical timeline (mobile) */}
              <ol className="relative space-y-1 md:hidden">
                <span
                  className="absolute bottom-6 left-7 top-6 w-px bg-border"
                  aria-hidden="true"
                />
                {steps.map((s, i) => {
                  const done = i <= active;
                  const isActive = i === active;
                  return (
                    <li key={s.title} className="relative">
                      <button
                        type="button"
                        onClick={() => setActive(i)}
                        aria-pressed={isActive}
                        className="flex w-full items-center gap-4 py-2 text-left focus:outline-none"
                      >
                        <StepNode
                          icon={s.icon}
                          index={i}
                          done={done}
                          isActive={isActive}
                          color={mixBrand(i / (steps.length - 1))}
                        />
                        <span
                          className={`text-sm font-semibold transition-colors ${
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

              {/* caret linking the active node to the description below (desktop) */}
              <span
                className="absolute -bottom-2 z-10 hidden h-4 w-4 -translate-x-1/2 rotate-45 rounded-sm transition-[left,background-color] duration-500 md:block"
                style={{ left: `${nodePoints[active].x}%`, backgroundColor: activeColor }}
                aria-hidden="true"
              />
            </div>

            {/* Description region */}
            <div className="relative grid items-center gap-8 p-8 md:grid-cols-2 md:p-10">
              {/* soft glow in the active colour */}
              <span
                className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full opacity-20 blur-3xl transition-colors duration-500"
                style={{ backgroundColor: activeColor }}
                aria-hidden="true"
              />
              <div
                key={active}
                className="relative animate-in fade-in slide-in-from-bottom-2 duration-500"
              >
                <span
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-white shadow-glow transition-colors duration-500"
                  style={{ backgroundColor: activeColor }}
                >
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
                <div
                  className="pointer-events-none absolute -inset-3 rounded-[2rem] opacity-15 blur-2xl transition-colors duration-500"
                  style={{ backgroundColor: activeColor }}
                />
                <div
                  key={active}
                  className="relative flex min-h-[220px] items-center justify-center rounded-2xl border border-border bg-background p-6 shadow-elegant animate-in fade-in zoom-in-95 duration-500"
                >
                  {STAGE_MOCKS[steps[active].title]}
                </div>
              </div>
            </div>

            {/* Progress dots / play hint */}
            <div className="flex items-center justify-center gap-2 pb-8">
              {steps.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Go to ${s.title}`}
                  onClick={() => setActive(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === active
                      ? "w-8 bg-brand-gradient"
                      : "w-2 bg-border hover:bg-muted-foreground/40"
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

function SectionHeader({ label, title, desc }: { label: string; title: ReactNode; desc?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary-glow">
        {label}
      </p>
      <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">{title}</h2>
      {desc && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{desc}</p>}
    </div>
  );
}

function Hero() {
  const words = ["software", "websites", "tools", "systems"];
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
                className={`inline-block text-gradient-brand ${
                  animate ? "animate-in fade-in slide-in-from-bottom-2 duration-500" : ""
                }`}
              >
                {words[wi]}
              </span>
              <span className="absolute -bottom-1 left-0 h-[6px] w-full rounded-full bg-brand-gradient opacity-80" />
            </span>{" "}
            Zambian businesses run on.
          </h1>
        </Reveal>

        <Reveal delay={130}>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            A Lusaka studio building web apps, sites and internal tools — from first sketch to
            production. We ship in weeks, not quarters, and you own everything we make.
          </p>
        </Reveal>

        <Reveal delay={200}>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/auth">
              <Button
                size="lg"
                className="group h-13 gap-2 rounded-xl bg-brand-gradient px-7 text-base font-semibold text-white shadow-glow"
              >
                Start a free trial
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
                Tell us about your project
              </Button>
            </a>
          </div>
        </Reveal>

        <Reveal delay={260}>
          <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {["You own the code", "Ship in weeks", "Real people reply"].map((t) => (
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
      <section
        id="why"
        className="relative overflow-hidden border-t border-border bg-muted/40 py-24"
      >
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
                  <p className="mb-5 mt-2 text-[15px] leading-relaxed text-muted-foreground">
                    {w.desc}
                  </p>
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
              Got a half-baked idea? <span className="text-gradient-brand">Perfect.</span>
            </h2>
            <p className="mt-5 text-lg text-background/70">
              Bring us the napkin sketch, the "wouldn't it be cool if…", the thing you've been
              putting off. We'll figure out the rest together.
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
