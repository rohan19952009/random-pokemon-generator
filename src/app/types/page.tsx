import type { Metadata } from "next";
import Link from "next/link";
import { Layers, ArrowRight, Dna } from "lucide-react";
import { TYPE_META, getSpeciesByType } from "@/lib/pseo-data";

export const metadata: Metadata = {
  title: "All 18 Pokémon Types — Random Pickers, Stats & Fusion Hubs",
  description:
    "Explore all 18 Pokémon types across 1,025 Gen 1–9 species. View species counts, average BST, offensive/defensive type matchups, random pickers, and top fusions.",
  alternates: {
    canonical: "https://randompokemongenerator.info/types",
  },
  openGraph: {
    title: "All 18 Pokémon Types Hub | Random Pokemon Generator",
    description:
      "Browse all 18 elemental Pokémon types with Gen 1–9 stats, weaknesses, resistances, and fusion combinations.",
    url: "https://randompokemongenerator.info/types",
  },
};

export default function TypesIndexPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "All 18 Pokémon Types — Pokédex & Fusion Directory",
      url: "https://randompokemongenerator.info/types",
      description:
        "Complete directory of all 18 elemental Pokémon types covering all 1,025 species across Generations 1 to 9.",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://randompokemongenerator.info/" },
        { "@type": "ListItem", position: 2, name: "Pokémon Types", item: "https://randompokemongenerator.info/types" },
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
            <Layers className="w-3.5 h-3.5 text-lab-accent" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
              18 Elemental Type Hubs · All 1,025 Species
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase italic mb-5">
            All 18 <span className="text-lab-accent text-glow">Pokémon Types</span>
          </h1>

          <p className="text-lab-text-muted max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            Every elemental typing in the Pokémon universe across Generations 1–9. Open any type hub for instant scoped random picks, defensive charts, top Base Stat Totals, and recommended fusions.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TYPE_META.map((meta) => {
            const data = getSpeciesByType(meta.id);
            return (
              <Link
                key={meta.id}
                href={`/types/${meta.id}`}
                prefetch={false}
                className="glass-card glass-card-hover p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-black uppercase text-white bg-type-${meta.id}`}
                    >
                      {meta.name}
                    </span>
                    <span className="text-xs font-mono text-slate-300">
                      {data.count} species
                    </span>
                  </div>

                  <h2 className="text-xl font-black text-lab-text mb-2">
                    {meta.name} Pokémon Hub
                  </h2>
                  <p className="text-xs text-lab-text-muted leading-relaxed">
                    {meta.tagline}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-300">
                    Avg BST {data.avgBst} · Top #{data.top12[0]?.id}
                  </span>
                  <span className="font-black text-lab-accent inline-flex items-center gap-1 uppercase tracking-wider text-[10px]">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-14 glass-card p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-lab-accent/30">
          <div>
            <h2 className="text-2xl font-black text-lab-text mb-2">
              Want to Fuse Any Two Types?
            </h2>
            <p className="text-sm text-lab-text-muted max-w-xl">
              Test dual-type combinations like Water/Ground, Fairy/Steel, or Dragon/Ghost across all 1,025 species inside the All-1,025 Fusion Generator.
            </p>
          </div>
          <Link
            href="/tools/fusion-generator"
            prefetch={false}
            className="lab-button lab-button-primary flex-shrink-0 text-xs uppercase tracking-widest"
          >
            <Dna className="w-4 h-4" />
            <span>Open Fusion Lab</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
