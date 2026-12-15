import type { Metadata } from "next";
import Link from "next/link";
import { Globe, ArrowRight, Dna } from "lucide-react";
import { getOfficialArtworkUrl } from "@/lib/fusion-engine";
import { GENERATION_META, getSpeciesByGeneration } from "@/lib/pseo-data";

export const metadata: Metadata = {
  title: "All 9 Pokémon Generations & Regions — Kanto (#1) to Paldea (#1025)",
  description:
    "Explore all 9 Pokémon Generations from Kanto (Gen 1) to Paldea (Gen 9). View full Dex ranges, starter trios, regional stats, random pickers, and fusion hubs.",
  alternates: {
    canonical: "https://randompokemongenerator.info/generations",
  },
  openGraph: {
    title: "All 9 Pokémon Generations Hub | Random Pokemon Generator",
    description:
      "Browse Generations 1–9 (1,025 Pokémon) with region statistics, starters, legendaries, and scoped generators.",
    url: "https://randompokemongenerator.info/generations",
  },
};

export default function GenerationsIndexPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "All 9 Pokémon Generations — Kanto to Paldea Hub",
      url: "https://randompokemongenerator.info/generations",
      description:
        "Complete National Dex breakdown across Generations 1 through 9 covering all 1,025 Pokémon.",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://randompokemongenerator.info/" },
        { "@type": "ListItem", position: 2, name: "Generations", item: "https://randompokemongenerator.info/generations" },
      ],
    },
  ];

  return (
    <div className="w-full pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="py-12 md:py-16">
        <div className="container mx-auto px-6 max-w-6xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-6">
            <Globe className="w-3.5 h-3.5 text-lab-accent" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
              Generations 1–9 · National Dex #0001–#1025
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase italic mb-5">
            All 9 <span className="text-lab-accent text-glow">Pokémon Regions</span>
          </h1>

          <p className="text-lab-text-muted max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            Jump into any Pokémon era from 1996 Kanto through Generation 9 Paldea. Every region hub features starter trios, top Base Stat Total leaders, type distributions, and instant fusion links.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-4 md:px-8 max-w-6xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GENERATION_META.map((g) => {
            const stats = getSpeciesByGeneration(g.gen);
            return (
              <Link
                key={g.slug}
                href={`/generations/${g.slug}`}
                prefetch={false}
                className="glass-card glass-card-hover p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-3 py-1 rounded-lg bg-lab-accent/15 border border-lab-accent/30 text-lab-accent text-xs font-black uppercase">
                      Gen {g.gen} · {g.region}
                    </span>
                    <span className="text-xs font-mono text-slate-300">{g.dexRange}</span>
                  </div>

                  <h2 className="text-xl font-black text-lab-text mb-2">{g.label}</h2>
                  <p className="text-xs text-lab-text-muted leading-relaxed mb-4">
                    {g.summary}
                  </p>

                  {/* Starter Trio Previews */}
                  <div className="flex items-center gap-3">
                    {g.starterIds.map((sid) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={sid}
                        src={getOfficialArtworkUrl(sid)}
                        alt={`Starter #${sid}`}
                        width={48}
                        height={48}
                        loading="lazy"
                        className="w-12 h-12 object-contain"
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-300">
                    {stats.count} species · Avg BST {stats.avgBst}
                  </span>
                  <span className="font-black text-lab-accent inline-flex items-center gap-1 uppercase tracking-wider text-[10px]">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="glass-card p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-lab-accent/30">
          <div>
            <h2 className="text-2xl font-black text-lab-text mb-2">
              Cross-Generation Fusion Lab
            </h2>
            <p className="text-sm text-lab-text-muted max-w-xl">
              Combine any Kanto legend with any Paldea Paradox Pokémon inside the live Canvas Fusion Generator.
            </p>
          </div>
          <Link
            href="/tools/fusion-generator?head=6&body=1008"
            prefetch={false}
            className="lab-button lab-button-primary flex-shrink-0 text-xs uppercase tracking-widest"
          >
            <Dna className="w-4 h-4" />
            <span>Try Charizard × Miraidon</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
