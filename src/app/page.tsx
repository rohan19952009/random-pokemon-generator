import type { Metadata } from "next";
import Link from "next/link";
import HomeGeneratorClient from "@/components/HomeGeneratorClient";
import { AdSenseBuffer } from "@/components/AdSenseBuffer";
import { GENERATION_LINKS, TYPE_LINKS } from "@/lib/seo-constants";
import { buildPageMetadata } from "@/lib/seo-utils";
import {
  Zap,
  Shield,
  Activity,
  Cpu,
  Database,
  Layers,
  Dna,
  Globe,
  Sparkles,
  Crown,
  Swords,
} from "lucide-react";

export const metadata: Metadata = buildPageMetadata({
  title: "Random Pokémon Generator — Gen 1–9 Team & Nuzlocke Picker",
  description:
    "Generate random Pokémon across all 1,025 Gen 1–9 species (#0001–#1025). Filter by type, region, Legendary, or Starter and build balanced teams.",
  path: "/",
  ogTitle: "Random Pokémon Generator — Gen 1–9 Team & Nuzlocke Picker",
  keywords: [
    "random pokemon generator",
    "random pokemon picker",
    "random pokemon team generator",
    "nuzlocke pokemon generator",
    "pokemon generator all generations",
  ],
});

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://randompokemongenerator.info/#organization",
      name: "Random Pokemon Generator",
      url: "https://randompokemongenerator.info/",
      logo: {
        "@type": "ImageObject",
        url: "https://randompokemongenerator.info/logo-v2.webp",
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "support@randompokemongenerator.info",
        url: "https://randompokemongenerator.info/contact",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://randompokemongenerator.info/#website",
      name: "Random Pokemon Generator",
      url: "https://randompokemongenerator.info/",
      publisher: { "@id": "https://randompokemongenerator.info/#organization" },
      description:
        "All-in-one Random Pokémon Generator, Challenge-Run Roller, Interactive Pokédex Hubs, and Pokémon Calculators covering all 1,025 Gen 1–9 species.",
    },
    {
      "@type": "WebApplication",
      "@id": "https://randompokemongenerator.info/#app",
      name: "Random Pokémon Generator (Gen 1–9)",
      url: "https://randompokemongenerator.info/",
      publisher: { "@id": "https://randompokemongenerator.info/#organization" },
      description:
        "Free browser-based Random Pokémon Generator supporting all 1,025 National Pokédex species across Kanto through Paldea with region, type, Legendary, and Mythical filters.",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript enabled in any modern desktop or mobile browser.",
      featureList: [
        "Filter all 1,025 Gen 1–9 Pokémon by Generation and Elemental Type",
        "Toggle Legendary and Mythical exclusions for Nuzlocke runs",
        "Save up to 6 Pokémon to a persistent Lab Team Bar",
        "Access Team Planner, Type Weakness, IV, Catch Rate, and Shiny Odds calculators",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
  ],
};

const QUICK_PRESETS = [
  { href: "/tools/team-planner", label: "6-Slot Team Builder", icon: Swords },
  { href: "/nuzlocke-generator", label: "Nuzlocke Generator", icon: Shield },
  { href: "/starter-pokemon-generator", label: "Starter Trio Roller", icon: Zap },
  { href: "/legendary-pokemon-generator", label: "Legendary Roller", icon: Crown },
  { href: "/shiny-pokemon-generator", label: "Shiny Showcase Roller", icon: Sparkles },
  { href: "/tools/fusion-generator", label: "Fusion Lab Tool", icon: Dna },
];

export default function Home() {
  return (
    <div className="w-full min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero: Pure Server-Rendered Above-the-Fold Banner */}
      <section className="relative py-10 md:py-16 overflow-hidden">
        <div className="container mx-auto px-6 relative z-10 flex flex-col items-center text-center hero-fade-in">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-6">
            <Activity className="w-3.5 h-3.5 text-lab-accent" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
              All 1,025 Species · Gen 1–9
            </span>
          </div>

          <h1 className="text-4xl md:text-7xl font-black text-lab-text tracking-tighter leading-[0.92] mb-6 uppercase">
            <span className="text-lab-accent text-glow italic">Random Pokémon</span>{" "}
            <br className="hidden md:block" /> Generator
          </h1>

          <p className="text-lab-text-muted font-medium text-lg md:text-xl max-w-2xl mb-8 leading-relaxed">
            Roll random Pokémon across{" "}
            <span className="text-lab-text font-semibold">Kanto (#0001)</span> through{" "}
            <span className="text-lab-text font-semibold">Paldea (#1025)</span>. Filter by generation, type, or Nuzlocke exclusions and save a full squad of 6.
          </p>

          <div className="flex flex-wrap justify-center gap-5 text-slate-300">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <Database className="w-3.5 h-3.5 text-lab-accent" /> 1,025 National Dex Species
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <Cpu className="w-3.5 h-3.5 text-lab-accent" /> Instant Browser Rolls
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <Layers className="w-3.5 h-3.5 text-lab-accent" /> Gen 9 Type &amp; Stat Data
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Generator Client Island */}
      <HomeGeneratorClient />

      {/* Challenge-Run & Preset Generator Hubs */}
      <section className="py-12 border-t border-lab-border bg-white/[0.015] below-fold-section">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-lab-accent mb-1">
                Specialized Roll Modes
              </p>
              <h2 className="text-2xl md:text-3xl font-black text-lab-text tracking-tight uppercase italic">
                Challenge Run &amp; Preset Generators
              </h2>
            </div>
            <Link
              href="/pokemon"
              prefetch={false}
              className="text-xs font-bold text-lab-accent hover:underline"
            >
              Browse All 1,025 Pokémon Directory →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {QUICK_PRESETS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className="glass-card glass-card-hover p-4 flex flex-col items-center text-center gap-2.5"
              >
                <div className="w-9 h-9 rounded-xl bg-lab-accent/10 border border-lab-accent/25 flex items-center justify-center text-lab-accent">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-lab-text">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Programmatic SEO Internal Link Directory: Types, Generations & Calculators */}
      <section className="py-16 border-t border-lab-border bg-white/[0.01] below-fold-section">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-lab-accent mb-2">
                Full Pokédex Directory
              </p>
              <h2 className="text-2xl md:text-4xl font-black text-lab-text tracking-tight uppercase italic">
                Explore by Type &amp; Generation
              </h2>
            </div>
            <Link
              href="/tools"
              prefetch={false}
              className="lab-button lab-button-primary text-xs uppercase tracking-widest self-start md:self-auto"
            >
              <Swords className="w-4 h-4" />
              <span>Open All 9 Calculators &amp; Tools</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* All 18 Types */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-lab-accent flex items-center gap-2">
                  <Layers className="w-4 h-4" /> Browse All 18 Types
                </h3>
                <Link
                  href="/types"
                  prefetch={false}
                  className="text-xs font-bold text-slate-300 hover:text-lab-accent"
                >
                  View Directory →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {TYPE_LINKS.map((t) => (
                  <Link
                    key={t.id}
                    href={`/types/${t.id}`}
                    prefetch={false}
                    className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase text-white bg-type-${t.id} hover:opacity-90`}
                  >
                    {t.name}
                  </Link>
                ))}
              </div>
            </div>

            {/* All 9 Generations */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-lab-accent flex items-center gap-2">
                  <Globe className="w-4 h-4" /> Browse All 9 Generations
                </h3>
                <Link
                  href="/generations"
                  prefetch={false}
                  className="text-xs font-bold text-slate-300 hover:text-lab-accent"
                >
                  View Directory →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {GENERATION_LINKS.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/generations/${g.slug}`}
                    prefetch={false}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/5 border border-white/10 text-slate-200 hover:border-lab-accent hover:text-lab-accent transition-colors"
                  >
                    Gen {g.gen} · {g.region}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lab Documentation Section (Pure Server HTML Article) */}
      <section className="bg-lab-bg relative py-24 border-t border-lab-border overflow-hidden below-fold-section">
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto">
            <article className="prose prose-invert max-w-none mb-20">
              <header className="flex items-center gap-3 mb-10">
                <div className="h-1 w-12 bg-lab-accent" />
                <h2 className="text-3xl md:text-4xl font-black text-lab-text uppercase tracking-tighter m-0 italic">
                  How the Random Pokémon Generator Works
                </h2>
              </header>

              <div className="space-y-10 text-lab-text-muted leading-relaxed">
                <section>
                  <h3 className="text-lab-accent text-xl font-black uppercase tracking-widest mb-4 flex items-center gap-3">
                    <Zap className="w-5 h-5" />
                    Nuzlocke, Monotype &amp; Challenge Setup
                  </h3>
                  <p>
                    Filter any generation from <strong className="text-lab-text">Kanto (#0001)</strong> to <strong className="text-lab-text">Paldea (#1025)</strong>, pick an elemental type, and toggle Legendary or Mythical exclusions to generate rule-compliant challenge teams. Save favorites directly into the persistent Lab Team Bar and audit weaknesses in the{" "}
                    <Link href="/tools/team-planner" prefetch={false} className="text-lab-accent underline">
                      Team Planner
                    </Link>{" "}
                    or{" "}
                    <Link href="/tools/type-weakness" prefetch={false} className="text-lab-accent underline">
                      Type Weakness Calculator
                    </Link>
                    .
                  </p>
                </section>

                <AdSenseBuffer id="content-middle-ad" height="150px" label="Advertisement" className="my-10" />

                <section>
                  <h3 className="text-lab-accent text-xl font-black uppercase tracking-widest mb-4 flex items-center gap-3">
                    <Database className="w-5 h-5" />
                    Verified Gen 1–9 National Dex Coverage
                  </h3>
                  <p>
                    Every entry maps cleanly to PokéAPI v2 National Dex records: Gen 1 (151), Gen 2 (100), Gen 3 (135), Gen 4 (107), Gen 5 (156), Gen 6 (72), Gen 7 (88), Gen 8 Galar &amp; Hisui (96), and Gen 9 Paldea, Kitakami &amp; Blueberry (120) — totaling <strong>1,025 species</strong>. This web generator creates random rosters cleanly without modifying game ROM files.
                  </p>
                </section>

                <section className="p-6 md:p-8 rounded-3xl bg-white/5 border border-white/10">
                  <h3 className="text-lab-accent text-lg font-black uppercase tracking-widest mb-3 flex items-center gap-3">
                    <Dna className="w-5 h-5" />
                    Related Interactive Calculators &amp; Fusion Lab
                  </h3>
                  <p className="text-sm leading-relaxed mb-0">
                    Test stat builds in our{" "}
                    <Link href="/tools/iv-calculator" prefetch={false} className="text-lab-accent underline">
                      IV Calculator
                    </Link>
                    , verify capture odds in the{" "}
                    <Link href="/tools/catch-rate" prefetch={false} className="text-lab-accent underline">
                      Catch Rate Calculator
                    </Link>
                    , check outbreak odds in the{" "}
                    <Link href="/tools/shiny-odds" prefetch={false} className="text-lab-accent underline">
                      Shiny Odds Calculator
                    </Link>
                    , or experiment inside our companion{" "}
                    <Link href="/tools/fusion-generator" prefetch={false} className="text-lab-accent underline">
                      Fusion Generator
                    </Link>
                    .
                  </p>
                </section>
              </div>
            </article>

            {/* Visible FAQ Section for Users & AEO */}
            <div className="mb-20">
              <h2 className="text-3xl font-black mb-8 text-center text-lab-text uppercase tracking-tighter italic">
                Frequently Asked Questions
              </h2>
              <div className="grid gap-5">
                <FAQItem
                  question="How many Pokémon does the Random Pokémon Generator support?"
                  answer="All 1,025 National Pokédex species from Bulbasaur (#0001) through Pecharunt (#1025), filterable by generation, elemental type, batch count, and Legendary or Mythical exclusion."
                />
                <FAQItem
                  question="Can I generate balanced Nuzlocke or monotype challenge teams?"
                  answer="Yes. Use our dedicated Nuzlocke Generator, Type Hubs, or 6-Slot Team Planner to check defensive weaknesses and offensive coverage across your rolled team."
                />
                <FAQItem
                  question="Does this tool alter game ROMs or save files?"
                  answer="No. It is an independent browser-based generator and calculator suite for planning playthroughs, drafting squads, and art prompts."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <FeatureItem
                icon={<Zap className="text-lab-accent" />}
                title="Fast Static Delivery"
                description="Pre-rendered pages deployed on Cloudflare Pages edge nodes with zero login walls and persistent browser-only team saving."
              />
              <FeatureItem
                icon={<Shield className="text-lab-accent" />}
                title="Transparent Data & Attribution"
                description="Powered by PokéAPI v2 species tables and community-attributed visual assets documented openly in our Credits and Methodology pages."
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <div className="glass-card p-6 border-lab-border">
      <h3 className="text-lg font-bold mb-2 text-lab-text flex items-center gap-3 italic">
        <span className="w-1.5 h-1.5 rounded-full bg-lab-accent inline-block flex-shrink-0" />
        {question}
      </h3>
      <p className="text-slate-300 leading-relaxed text-sm ml-4 border-l border-lab-border pl-5">
        {answer}
      </p>
    </div>
  );
}

function FeatureItem({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-6 items-start p-6 rounded-3xl hover:bg-white/5 transition-colors group">
      <div className="flex-shrink-0 w-14 h-14 glass-card rounded-2xl flex items-center justify-center text-lab-accent group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <div>
        <h3 className="text-xl font-bold mb-2 text-lab-text uppercase tracking-tight italic">
          {title}
        </h3>
        <p className="text-slate-300 leading-relaxed text-sm">{description}</p>
      </div>
    </div>
  );
}
