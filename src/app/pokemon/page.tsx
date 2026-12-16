import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Dna, Layers, Sparkles } from "lucide-react";
import {
  FUSION_SPECIES,
  computeBst,
  getOfficialArtworkUrl,
} from "@/lib/fusion-engine";
import { GENERATION_META, TYPE_META } from "@/lib/pseo-data";
import { getPilotParentEntries, PILOT_FUSION_PAIRS } from "@/lib/seo-registry";
import {
  NATIONAL_DEX_COUNT,
  ORDERED_FUSIONS_INCLUDING_SELF,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  toPokemonSlug,
} from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "All 1,025 Pokémon Directory — Stats, Generations & Fusions",
  description:
    "Browse all 1,025 Pokémon from Bulbasaur (#0001) to Pecharunt (#1025) across Gen 1–9. Open curated fusion hubs, type pages, and 1-click live fusions.",
  path: "/pokemon",
  ogTitle: "All 1,025 Pokémon Directory & Fusion Hubs",
  keywords: [
    "all 1025 pokemon",
    "pokemon fusion list",
    "pokemon pokedex directory",
    "pokemon fusion hubs",
  ],
});

export default function PokemonDirectoryPage() {
  const pilotParents = getPilotParentEntries();
  const pilotSlugSet = new Set(pilotParents.map((p) => p.slug));

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "All 1,025 Pokémon Directory & Fusion Hubs",
      url: "https://randompokemongenerator.info/pokemon",
      description: `Complete index of all ${NATIONAL_DEX_COUNT} National Pokédex Pokémon across 9 generations linked to ${ORDERED_FUSIONS_INCLUDING_SELF.toLocaleString()} fusion possibilities.`,
    },
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Pokémon Directory", path: "/pokemon" },
    ]),
  ];

  return (
    <div className="w-full pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300 mb-6">
            <Link href="/" prefetch={false} className="hover:text-lab-accent">
              Home
            </Link>
            <span>/</span>
            <span className="text-lab-accent font-bold">All 1,025 Pokémon</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-5">
            <Dna className="w-3.5 h-3.5 text-lab-accent" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
              Complete National Dex · Gen 1 to Gen 9
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase italic mb-5">
            All 1,025 <span className="text-lab-accent text-glow">Pokémon Directory</span>
          </h1>

          <p className="text-lab-text-muted max-w-3xl text-base md:text-lg leading-relaxed mb-8">
            Explore every Pokémon from Kanto (#0001 Bulbasaur) through Paldea (#1025 Pecharunt). Open dedicated partner hubs for flagship Pokémon, inspect directional fusion guides, or launch any species directly in our live fusion generator.
          </p>

          <div className="flex flex-wrap gap-2">
            {GENERATION_META.map((g) => (
              <a
                key={g.slug}
                href={`#gen-${g.gen}`}
                className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:border-lab-accent hover:text-lab-accent transition-colors"
              >
                Gen {g.gen} ({g.region})
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-14">
        {/* Pilot Parent Fusion Hubs */}
        <section className="glass-card p-6 md:p-8 border-lab-accent/25">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight">
                Featured Pokémon Fusion Hubs ({pilotParents.length})
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Deep strategy guides showing Head vs. Body stat splits, highest BST partners, fastest combinations, and custom sprite coverage.
              </p>
            </div>
            <Link
              href="/fusions"
              prefetch={false}
              className="text-xs font-bold text-lab-accent hover:underline inline-flex items-center gap-1"
            >
              <span>Browse Fusion Encyclopedia</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {pilotParents.map(({ species, route }) => (
              <Link
                key={species.id}
                href={route}
                prefetch={false}
                className="rounded-2xl bg-white/[0.03] border border-white/10 hover:border-lab-accent/50 p-3 flex flex-col items-center text-center transition-colors group"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getOfficialArtworkUrl(species.id)}
                  alt={`${species.name} official artwork`}
                  width={72}
                  height={72}
                  loading="lazy"
                  className="w-16 h-16 object-contain mb-2 group-hover:scale-105 transition-transform"
                />
                <span className="text-[10px] font-mono text-slate-400">
                  #{String(species.id).padStart(4, "0")}
                </span>
                <span className="text-xs font-black text-lab-text group-hover:text-lab-accent">
                  {species.name} Fusions
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 uppercase">
                  {species.types.join(" / ")}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Directional Combinations */}
        <section className="glass-card p-6 md:p-8 border-white/10 below-fold-section">
          <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight mb-2">
            Popular Forward &amp; Reverse Fusion Guides ({PILOT_FUSION_PAIRS.length})
          </h2>
          <p className="text-xs text-slate-300 mb-5">
            Compare directional Head + Body stat weighting, defensive matchups, and custom sprite variants for top combinations.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PILOT_FUSION_PAIRS.map((pair) => (
              <Link
                key={pair.route}
                href={pair.route}
                prefetch={false}
                className="rounded-xl bg-white/[0.03] border border-white/10 hover:border-lab-accent/50 p-3.5 flex items-center justify-between gap-3 transition-colors group"
              >
                <div>
                  <p className="text-sm font-black text-lab-text group-hover:text-lab-accent">
                    {pair.fusedName}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {pair.head.name} Head + {pair.body.name} Body
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-lab-accent shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        {/* Complete 1,025 Species Index Grouped by Generation */}
        {GENERATION_META.map((gen) => {
          const members = FUSION_SPECIES.filter((s) => s.gen === gen.gen);
          return (
            <section
              key={gen.slug}
              id={`gen-${gen.gen}`}
              className="glass-card p-6 md:p-8 border-white/10 below-fold-section"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-lab-text uppercase tracking-tight">
                    {gen.label} — {members.length} Species ({gen.dexRange})
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">{gen.games}</p>
                </div>
                <Link
                  href={`/generations/${gen.slug}`}
                  prefetch={false}
                  className="px-3.5 py-2 rounded-xl bg-lab-accent/10 border border-lab-accent/30 text-xs font-bold text-lab-accent hover:bg-lab-accent hover:text-lab-bg transition-colors"
                >
                  Open {gen.region} Hub
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5 text-xs">
                {members.map((s) => {
                  const slug = toPokemonSlug(s.name);
                  const hasHub = pilotSlugSet.has(slug);
                  const href = hasHub
                    ? `/pokemon/${slug}/fusions`
                    : `/tools/fusion-generator#head=${s.id}&body=6`;
                  return (
                    <Link
                      key={s.id}
                      href={href}
                      prefetch={false}
                      className="rounded-xl bg-white/[0.025] border border-white/10 hover:border-lab-accent/40 px-3 py-2 flex flex-col justify-between transition-colors"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>#{String(s.id).padStart(4, "0")}</span>
                        <span>BST {computeBst(s.stats)}</span>
                      </div>
                      <span className="font-bold text-lab-text truncate mt-0.5">
                        {s.name}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase mt-0.5">
                        {s.types.join("/")}
                        {hasHub ? " · Hub" : ""}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Browse by Type */}
        <section className="glass-card p-6 border-white/10 below-fold-section">
          <h2 className="text-lg font-black text-lab-text uppercase tracking-tight mb-4 flex items-center gap-2">
            <Layers className="w-4 h-4 text-lab-accent" />
            <span>Explore Pokémon by Elemental Type</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {TYPE_META.map((t) => (
              <Link
                key={t.id}
                href={`/types/${t.id}`}
                prefetch={false}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase text-white bg-type-${t.id} hover:opacity-90`}
              >
                {t.name}
              </Link>
            ))}
          </div>
          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap gap-3 text-xs">
            <Link href="/tools/fusion-generator" prefetch={false} className="inline-flex items-center gap-1.5 text-lab-accent font-bold hover:underline">
              <Sparkles className="w-3.5 h-3.5" /> Open Interactive Fusion Generator
            </Link>
            <Link href="/how-it-works" prefetch={false} className="text-slate-300 hover:text-lab-accent">
              How Fusion Stats &amp; Types Work
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
