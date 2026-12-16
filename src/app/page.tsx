import Link from "next/link";
import HomeGeneratorClient from "@/components/HomeGeneratorClient";
import { AdSenseBuffer } from "@/components/AdSenseBuffer";
import { GENERATION_LINKS, TYPE_LINKS } from "@/lib/seo-constants";
import {
  Zap,
  Shield,
  Activity,
  Cpu,
  Database,
  Layers,
  Dna,
  Globe,
} from "lucide-react";

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Random Pokemon Generator",
    url: "https://randompokemongenerator.info",
    description:
      "Generate random Pokémon across Generations 1–9 (1,025 species), fuse any two Pokémon, calculate IVs, catch rates, shiny odds, and build balanced teams.",
  },
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Pokédex Lab — Advanced Random Pokémon Generator",
    description:
      "Free interactive Random Pokémon Generator supporting all 1,025 species from Kanto to Paldea with region, type, Legendary, and Mythical filters.",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    url: "https://randompokemongenerator.info",
  },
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
              All 1,025 Species · Gen 1–9 Sync
            </span>
          </div>

          <h1 className="text-4xl md:text-7xl font-black text-lab-text tracking-tighter leading-[0.92] mb-6 uppercase">
            Advanced <span className="text-lab-accent text-glow italic">Random Pokemon</span>{" "}
            <br className="hidden md:block" /> Generator
          </h1>

          <p className="text-lab-text-muted font-medium text-lg md:text-xl max-w-2xl mb-8 leading-relaxed">
            Use our professional Pokémon database to discover, generate, and fuse random Pokémon from{" "}
            <span className="text-lab-text font-semibold">Kanto (#1)</span> to{" "}
            <span className="text-lab-text font-semibold">Paldea (#1025)</span>.
          </p>

          <div className="flex flex-wrap justify-center gap-5 text-slate-300">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <Database className="w-3.5 h-3.5 text-lab-accent" /> 1,025 Signatures
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <Cpu className="w-3.5 h-3.5 text-lab-accent" /> Instant Extraction
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <Layers className="w-3.5 h-3.5 text-lab-accent" /> Accurate Base Stats
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Generator Client Island */}
      <HomeGeneratorClient />

      {/* Programmatic SEO Internal Link Directory: Types, Generations & Fusions */}
      <section className="py-16 border-t border-lab-border bg-white/[0.01] below-fold-section">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-lab-accent mb-2">
                Full Pokédex Directory
              </p>
              <h2 className="text-2xl md:text-4xl font-black text-lab-text tracking-tight uppercase italic">
                Explore Types, Generations &amp; Fusions
              </h2>
            </div>
            <Link
              href="/tools/fusion-generator"
              prefetch={false}
              className="lab-button lab-button-primary text-xs uppercase tracking-widest self-start md:self-auto"
            >
              <Dna className="w-4 h-4" />
              <span>Launch All-1,025 Fusion Lab</span>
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

      {/* Lab Documentation Section (Pure Server HTML) */}
      <section className="bg-lab-bg relative py-24 border-t border-lab-border overflow-hidden below-fold-section">
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto">
            <article className="prose prose-invert max-w-none mb-24">
              <header className="flex items-center gap-3 mb-10">
                <div className="h-1 w-12 bg-lab-accent" />
                <h2 className="text-4xl font-black text-lab-text uppercase tracking-tighter m-0 italic">
                  Random Pokemon Generator Guide
                </h2>
              </header>

              <div className="space-y-12 text-lab-text-muted leading-relaxed">
                <section>
                  <h3 className="text-lab-accent text-xl font-black uppercase tracking-widest mb-4 flex items-center gap-3">
                    <Zap className="w-5 h-5" />
                    How to use for Nuzlocke Challenges
                  </h3>
                  <p>
                    In a <strong className="text-lab-text">Nuzlocke Challenge</strong>, randomized encounters shape your entire run. Filter by region, elemental type, and toggle Legendary or Mythical exclusions to roll balanced starter teams and route encounters across Generations 1 through 9.
                  </p>
                  <p className="text-sm font-mono mt-4 border-l-2 border-lab-accent/30 pl-6 text-slate-300">
                    &gt; Tip: Save rolled teams directly to your persistent Lab Team bar and send them to the Team Planner or Fusion Generator in one click.
                  </p>
                </section>

                <AdSenseBuffer id="content-middle-ad" height="150px" label="Lab Resource Index" className="my-12" />

                <section>
                  <h3 className="text-lab-accent text-xl font-black uppercase tracking-widest mb-4 flex items-center gap-3">
                    <Database className="w-5 h-5" />
                    All Generations Supported (#0001 to #1025)
                  </h3>
                  <p>
                    From original Kanto starters to <strong className="text-lab-text">Paldea (#0906–#1025)</strong> Paradox Pokémon, every species carries verified typing, base stats, abilities, and weakness multipliers pulled directly from official Pokédex indices.
                  </p>
                </section>

                <section className="p-8 rounded-3xl bg-white/5 border border-white/10">
                  <h3 className="text-lab-accent text-xl font-black uppercase tracking-widest mb-4 flex items-center gap-3">
                    <Dna className="w-5 h-5" />
                    All-1,025 Pokemon Fusion Generator Matrix
                  </h3>
                  <p className="mb-4">
                    Our{" "}
                    <Link href="/tools/fusion-generator" prefetch={false} className="text-lab-accent underline">
                      Pokémon Fusion Generator
                    </Link>{" "}
                    combines Infinite Fusion community pixel art with a real-time client-side Canvas Fusion Engine so all 1,050,625 Head × Body combinations produce downloadable hybrid sprites, weighted stats, and type matchups. Explore curated picks in the{" "}
                    <Link href="/fusions" prefetch={false} className="text-lab-accent underline">
                      Fusion Encyclopedia
                    </Link>
                    .
                  </p>
                </section>
              </div>
            </article>

            {/* Comprehensive FAQ Section */}
            <div className="mb-24">
              <h2 className="text-3xl md:text-4xl font-black mb-10 text-center text-lab-text uppercase tracking-tighter italic">
                Frequently Asked Questions
              </h2>
              <div className="grid gap-5">
                <FAQItem
                  question="How many Pokémon does the Random Pokemon Generator support?"
                  answer="All 1,025 National Pokédex species from Generation 1 Kanto (#0001 Bulbasaur) through Generation 9 Paldea & Kitakami (#1025 Pecharunt), filterable by region, type, and Legendary/Mythical status."
                />
                <FAQItem
                  question="Does the Fusion Generator work with Gen 5–9 Pokémon like Miraidon and Pecharunt?"
                  answer="Yes. Pairs included in Infinite Fusion display custom community or autogen sprites from our R2 CDN, while any Generation 1–9 combination outside Infinite Fusion is synthesized live in your browser via our Canvas Fusion Engine."
                />
                <FAQItem
                  question="How are fused Pokémon base stats and types calculated?"
                  answer="Primary typing comes from the Head Pokémon and secondary typing comes from the Body Pokémon. Head governs 2/3 of HP, Sp. Atk, and Sp. Def, while Body governs 2/3 of Attack, Defense, and Speed."
                />
                <FAQItem
                  question="Are all calculators and games free on mobile and desktop?"
                  answer="Yes—all generators, type hubs, fusion tools, IV/catch-rate calculators, and mini-games run client-side for instant performance across phones, tablets, and desktops."
                />
              </div>
            </div>

            <h2 className="text-3xl font-black mb-10 text-center text-lab-text uppercase tracking-tighter">
              Generator Features
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <FeatureItem
                icon={<Zap className="text-lab-accent" />}
                title="Fast Edge Performance"
                description="Statically generated on Cloudflare's global edge with optimized WebP starter assets and zero blocking third-party scripts."
              />
              <FeatureItem
                icon={<Shield className="text-lab-accent" />}
                title="Verified Gen 1–9 Data"
                description="Accurate types, base stats, abilities, and Gen 9 offensive/defensive damage multipliers across all 1,025 species."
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
    <div className="glass-card p-7 border-lab-border">
      <h3 className="text-lg font-bold mb-2.5 text-lab-text flex items-center gap-3 italic">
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
