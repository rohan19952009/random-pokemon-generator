"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { getRandomPokemon, type Pokemon, type PokemonCount } from "@/lib/pokeapi";
import { INITIAL_POKEMON } from "@/lib/initial-data";
import { PokemonCard } from "@/components/PokemonCard";
import { FilterPanel } from "@/components/FilterPanel";
import ScanningOverlay from "@/components/ScanningOverlay";
import { AdSenseBuffer } from "@/components/AdSenseBuffer";
import { GENERATION_META, TYPE_META } from "@/lib/pseo-data";
import {
  RefreshCw,
  ChevronRight,
  Terminal,
  Zap,
  Shield,
  Activity,
  Cpu,
  Database,
  Layers,
  Dna,
  Globe,
} from "lucide-react";

const PokemonModal = dynamic(
  () => import("@/components/PokemonModal").then((mod) => mod.PokemonModal),
  { ssr: false }
);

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
  const [pokemon, setPokemon] = useState<Pokemon[]>(INITIAL_POKEMON);
  const [loading, setLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);
  const [filters, setFilters] = useState<{
    region: string;
    type: string;
    count: PokemonCount;
    isLegendary: boolean;
    isMythical: boolean;
  }>({
    region: "all",
    type: "all",
    count: 12,
    isLegendary: false,
    isMythical: false,
  });

  const [selectedPokemon, setSelectedPokemon] = useState<Pokemon | null>(null);

  const handleShowDetails = (p: Pokemon) => {
    setSelectedPokemon(p);
  };

  const preloadImages = (pList: Pokemon[]) => {
    if (typeof window === "undefined" || pList.length === 0) return;
    pList.slice(0, 6).forEach((p) => {
      const img = new window.Image();
      img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.id}.png`;
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const cached = localStorage.getItem("poke_gen_results");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPokemon(parsed);
          }
        } catch {
          // Ignore malformed local cache
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const results = await getRandomPokemon(filters.count, {
        region: filters.region,
        type: filters.type,
        isLegendary: filters.isLegendary,
        isMythical: filters.isMythical,
      });
      await new Promise((resolve) => setTimeout(resolve, 450));
      setPokemon(results);
      preloadImages(results);
      localStorage.setItem("poke_gen_results", JSON.stringify(results));
    } catch (error) {
      console.error("Generation failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setVisibleCount(12);
    handleGenerate();
  };

  return (
    <div className="w-full min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero: Digital Scanner Interface */}
      <section className="relative py-10 md:py-16 overflow-hidden">
        <div className="container mx-auto px-6 relative z-10 flex flex-col items-center text-center hero-fade-in">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-6">
            <Activity className="w-3.5 h-3.5 text-lab-accent animate-pulse" />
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

      {/* Main Interactive Generator */}
      <section
        aria-label="Random Pokémon Generator Controls and Results"
        className="container mx-auto px-4 md:px-8 mt-2 relative z-20 pb-24"
      >
        <div className="max-w-6xl mx-auto">
          <FilterPanel
            onGenerate={handleRefresh}
            filters={filters}
            setFilters={setFilters}
            loading={loading}
          />

          <h2 className="sr-only">Generated Pokémon Results</h2>

          <div className="relative min-h-[560px] mt-10">
            <ScanningOverlay isVisible={loading} />

            {/* Results Grid */}
            <div
              className={`grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 transition-all duration-300 ${
                loading ? "opacity-25 scale-[0.98]" : "opacity-100 scale-100"
              }`}
            >
              {pokemon.slice(0, visibleCount).map((p, i) => (
                <PokemonCard
                  key={`${p.id}-${i}`}
                  pokemon={p}
                  index={i}
                  onShowDetails={handleShowDetails}
                />
              ))}
            </div>

            {/* Empty state */}
            {!loading && pokemon.length === 0 && (
              <div className="flex flex-col items-center justify-center py-28 px-6 glass-card border-dashed">
                <div className="w-20 h-20 bg-lab-accent/5 rounded-full flex items-center justify-center mb-6 text-lab-accent border border-lab-accent/20">
                  <Terminal className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-black text-lab-text mb-2 uppercase tracking-tighter italic">
                  Signal Interference
                </h3>
                <p className="text-lab-text-muted text-center max-w-sm">
                  We couldn&apos;t detect any Pokémon matching those specific parameters. Adjust your filters and try again.
                </p>
              </div>
            )}
          </div>

          {/* Pagination Area */}
          {!loading && pokemon.length > visibleCount && (
            <div className="flex justify-center mt-14 relative z-30">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="lab-button lab-button-outline px-12 py-4 uppercase tracking-[0.2em] text-xs font-black group"
              >
                <span>Extend Buffer Range</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          )}

          {/* Secondary Refresh Area */}
          {!loading && pokemon.length > 0 && (
            <div className="mt-20 p-10 glass-card flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-lab-accent/10 flex items-center justify-center mb-5 text-lab-accent border border-lab-accent/20">
                <RefreshCw className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black mb-2 uppercase tracking-tighter text-lab-text">
                Ready for a new list?
              </h3>
              <p className="text-lab-text-muted mb-7 max-w-md">
                Clear current results and generate a fresh set of Pokémon.
              </p>
              <button
                type="button"
                onClick={handleRefresh}
                className="lab-button lab-button-primary min-w-[240px]"
              >
                <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-700" />
                <span>Generate New Pokémon</span>
              </button>
            </div>
          )}

          <AdSenseBuffer id="home-middle-ad" height="280px" className="mt-16" />
        </div>
      </section>

      {/* Programmatic SEO Internal Link Directory: Types, Generations & Fusions */}
      <section className="py-16 border-t border-lab-border bg-white/[0.01]">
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
                {TYPE_META.map((t) => (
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
                {GENERATION_META.map((g) => (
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

      {/* Lab Documentation Section */}
      <section className="bg-lab-bg relative py-24 border-t border-lab-border overflow-hidden">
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

      {/* Global Overlays */}
      {selectedPokemon && (
        <div className="relative z-[1000]">
          <PokemonModal
            pokemon={selectedPokemon}
            onClose={() => setSelectedPokemon(null)}
          />
        </div>
      )}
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
