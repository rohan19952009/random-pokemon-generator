import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Dna, Sparkles, Wand2 } from "lucide-react";
import { getOfficialArtworkUrl } from "@/lib/fusion-engine";
import { CURATED_FUSION_SHOWCASE, GENERATION_META, TYPE_META } from "@/lib/pseo-data";

export const metadata: Metadata = {
  title: "All-1,025 Pokémon Fusion Encyclopedia — Best Combinations & Formulas",
  description:
    "Explore the top competitive, iconic, Gen 9 Paldea, and zero/single-weakness Pokémon fusions across all 1,025 species. Includes weighted stat formulas and 1-click links to generate every fusion live.",
  alternates: {
    canonical: "https://randompokemongenerator.info/fusions",
  },
  openGraph: {
    title: "Pokémon Fusion Encyclopedia (All 1,025 Gen 1–9) | Random Pokemon Generator",
    description:
      "24 curated top Pokémon fusions with stats, battle roles, defensive weaknesses, and official fusion formulas.",
    url: "https://randompokemongenerator.info/fusions",
  },
};

const CATEGORIES = [
  "Competitive S+ Tier",
  "Iconic Classics",
  "Gen 9 Paldea & Paradox",
  "Zero-Weakness & Type Synergy",
] as const;

export default function FusionsEncyclopediaPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "All-1,025 Pokémon Fusion Encyclopedia & Best Pairings",
      url: "https://randompokemongenerator.info/fusions",
      description:
        "Reference guide covering Infinite Fusion weighted stat formulas, dual-type inheritance rules, and top cross-generation Pokémon fusions.",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://randompokemongenerator.info/" },
        { "@type": "ListItem", position: 2, name: "Fusion Encyclopedia", item: "https://randompokemongenerator.info/fusions" },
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
        <div className="container mx-auto px-4 md:px-8 max-w-6xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-6">
            <Dna className="w-3.5 h-3.5 text-lab-accent" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
              1,050,625 Combinations · Gen 1–9
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase italic mb-5">
            Pokémon Fusion <span className="text-lab-accent text-glow">Encyclopedia</span>
          </h1>

          <p className="text-lab-text-muted max-w-3xl mx-auto text-base md:text-lg leading-relaxed mb-8">
            Curated competitive powerhouses, iconic Infinite Fusion community sprites, Generation 9 Paldea hybrids, and low-weakness defensive walls—each wired for instant live sprite generation.
          </p>

          <Link
            href="/tools/fusion-generator"
            prefetch={false}
            className="lab-button lab-button-primary inline-flex text-xs uppercase tracking-widest"
          >
            <Wand2 className="w-4 h-4" />
            <span>Open Interactive Fusion Lab</span>
          </Link>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-14">
        {/* AEO / GEO Formula Reference Box */}
        <section className="glass-card p-6 md:p-8 border-lab-accent/25">
          <h2 className="text-xl md:text-2xl font-black text-lab-text uppercase tracking-tight mb-4">
            How Pokémon Fusion Stats &amp; Typing Are Calculated
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-200 leading-relaxed">
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
              <h3 className="font-black text-lab-accent uppercase text-xs tracking-wider mb-2">
                1. Weighted Base Stats
              </h3>
              <p>
                Head Pokémon contributes <strong>2/3 of HP, Sp. Atk, and Sp. Def</strong> (plus 1/3 Body). Body Pokémon contributes <strong>2/3 of Attack, Defense, and Speed</strong> (plus 1/3 Head), rounded down.
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
              <h3 className="font-black text-lab-accent uppercase text-xs tracking-wider mb-2">
                2. Dual-Type Inheritance
              </h3>
              <p>
                Primary typing comes directly from the Head&apos;s first type. Secondary typing comes from the Body&apos;s second type (or primary type when monotype), automatically deduplicating identical types.
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
              <h3 className="font-black text-lab-accent uppercase text-xs tracking-wider mb-2">
                3. Dual-Engine Sprites
              </h3>
              <p>
                Pairs within Infinite Fusion load pixel-art custom/autogen sprites from our R2 CDN; Gen 5–9 cross-generation pairs synthesize real-time palette-transferred PNG fusions client-side.
              </p>
            </div>
          </div>
        </section>

        {/* Curated Fusion Categories */}
        {CATEGORIES.map((category) => {
          const items = CURATED_FUSION_SHOWCASE.filter((x) => x.category === category);
          return (
            <section key={category}>
              <h2 className="text-2xl md:text-3xl font-black text-lab-text uppercase tracking-tight mb-6">
                {category}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((item) => (
                  <Link
                    key={`${item.head.id}-${item.body.id}`}
                    href={`/tools/fusion-generator?head=${item.head.id}&body=${item.body.id}`}
                    prefetch={false}
                    className="glass-card glass-card-hover p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[10px] font-mono text-slate-300">
                          #{item.head.id} × #{item.body.id}
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                            item.hasVault
                              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                              : "bg-violet-500/15 text-violet-200 border-violet-400/30"
                          }`}
                        >
                          {item.hasVault ? (
                            <span className="inline-flex items-center gap-1">
                              <Sparkles className="w-2.5 h-2.5" /> Vault Sprite
                            </span>
                          ) : (
                            "Live Canvas Synth"
                          )}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 mb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getOfficialArtworkUrl(item.head.id)}
                          alt={item.head.name}
                          width={44}
                          height={44}
                          loading="lazy"
                          className="w-11 h-11 object-contain"
                        />
                        <span className="text-lab-accent font-black">×</span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getOfficialArtworkUrl(item.body.id)}
                          alt={item.body.name}
                          width={44}
                          height={44}
                          loading="lazy"
                          className="w-11 h-11 object-contain"
                        />
                        <div className="min-w-0">
                          <h3 className="text-xl font-black text-lab-text italic truncate">
                            {item.fusedName}
                          </h3>
                          <p className="text-[11px] text-slate-300 truncate">
                            {item.head.name} + {item.body.name}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {item.fusedTypes.map((t) => (
                          <span
                            key={t}
                            className={`text-[9px] font-black uppercase text-white px-2.5 py-0.5 rounded bg-type-${t}`}
                          >
                            {t}
                          </span>
                        ))}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-lab-accent">
                          Tier {item.tier} · BST {item.bst}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed mb-2">
                        {item.note}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Role: <strong className="text-slate-200">{item.role}</strong> ·{" "}
                        {item.weakCount} weakness{item.weakCount === 1 ? "" : "es"}
                        {item.immune.length > 0 ? ` · Immune: ${item.immune.join(", ")}` : ""}
                      </p>
                    </div>

                    <span className="text-xs font-black text-lab-accent uppercase tracking-wider inline-flex items-center gap-1 pt-3 border-t border-white/10">
                      Generate Fusion <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        {/* Silos Links */}
        <section className="pt-8 border-t border-white/10 space-y-6">
          <div>
            <h2 className="text-sm font-black uppercase tracking-widest text-lab-accent mb-3">
              Browse Type Matchup Hubs
            </h2>
            <div className="flex flex-wrap gap-2">
              {TYPE_META.map((t) => (
                <Link
                  key={t.id}
                  href={`/types/${t.id}`}
                  prefetch={false}
                  className={`px-3 py-1 rounded-lg text-xs font-black uppercase text-white bg-type-${t.id}`}
                >
                  {t.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-300 mb-3">
              Browse Generation Hubs
            </h2>
            <div className="flex flex-wrap gap-2">
              {GENERATION_META.map((g) => (
                <Link
                  key={g.slug}
                  href={`/generations/${g.slug}`}
                  prefetch={false}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/5 border border-white/10 text-slate-200 hover:border-lab-accent hover:text-lab-accent"
                >
                  Gen {g.gen} ({g.region})
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
