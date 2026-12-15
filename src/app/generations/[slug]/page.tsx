import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Crown, Dna, Globe } from "lucide-react";
import ScopedGeneratorWidget from "@/components/ScopedGeneratorWidget";
import { computeBst, getOfficialArtworkUrl, getSpeciesById } from "@/lib/fusion-engine";
import { GENERATION_META, TYPE_META, getGenerationMetaBySlug, getSpeciesByGeneration } from "@/lib/pseo-data";

export function generateStaticParams() {
  return GENERATION_META.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = getGenerationMetaBySlug(slug);
  if (!meta) return {};
  const data = getSpeciesByGeneration(meta.gen);

  return {
    title: `${meta.label} Random Pokémon Generator, Starters & Top Fusions (${data.count} Species)`,
    description: `Generate random ${meta.region} Pokémon (${meta.dexRange}) from ${meta.games}. Explore all ${data.count} ${meta.label} species, starters, legendaries, and top fusions.`,
    alternates: {
      canonical: `https://randompokemongenerator.info/generations/${meta.slug}`,
    },
    openGraph: {
      title: `${meta.label} Pokémon Hub | Random Pokemon Generator`,
      description: `All ${data.count} Pokémon from ${meta.region} (${meta.dexRange}) with starter trios, type breakdown, top BST leaders, and fusion links.`,
      url: `https://randompokemongenerator.info/generations/${meta.slug}`,
    },
  };
}

export default async function GenerationHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = getGenerationMetaBySlug(slug);
  if (!meta) notFound();

  const data = getSpeciesByGeneration(meta.gen);
  const starters = meta.starterIds
    .map((id) => getSpeciesById(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const siblings = GENERATION_META.filter((g) => g.gen !== meta.gen);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${meta.label} Pokémon Directory & Generator`,
      url: `https://randompokemongenerator.info/generations/${meta.slug}`,
      description: meta.summary,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://randompokemongenerator.info/" },
        { "@type": "ListItem", position: 2, name: "Generations", item: "https://randompokemongenerator.info/generations" },
        { "@type": "ListItem", position: 3, name: meta.label, item: `https://randompokemongenerator.info/generations/${meta.slug}` },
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
        <div className="container mx-auto px-4 md:px-8 max-w-6xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300 mb-6">
            <Link href="/" prefetch={false} className="hover:text-lab-accent">
              Home
            </Link>
            <span>/</span>
            <Link href="/generations" prefetch={false} className="hover:text-lab-accent">
              Generations
            </Link>
            <span>/</span>
            <span className="text-lab-accent font-bold">Gen {meta.gen} ({meta.region})</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="px-4 py-1.5 rounded-xl bg-lab-accent/15 border border-lab-accent/30 text-lab-accent text-xs font-black uppercase">
              Generation {meta.gen} · {meta.region} ({meta.era})
            </span>
            <span className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs font-mono text-slate-300">
              {meta.dexRange} · {data.count} Species · Avg BST {data.avgBst}
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase italic mb-5">
            {meta.region} <span className="text-lab-accent text-glow">Generation {meta.gen}</span>
          </h1>

          <div className="glass-card p-6 border-lab-accent/25 bg-white/[0.02] max-w-4xl">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-lab-accent mb-2">
              {meta.games} Regional Brief
            </p>
            <p className="text-base text-slate-200 leading-relaxed">
              {meta.summary} Across <strong>{data.count} Pokémon</strong> ({data.legendaries.length} Legendary &amp; Mythical), {meta.region} averages a Base Stat Total of <strong>{data.avgBst}</strong> and includes <strong>{data.ifVaultCount} Infinite Fusion sprite bases</strong> (plus live Canvas Fusion support for every pair).
            </p>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-12">
        {/* Scoped Picker */}
        <ScopedGeneratorWidget
          species={data.list.map((s) => ({
            id: s.id,
            name: s.name,
            gen: s.gen,
            types: s.types,
            bst: computeBst(s.stats),
          }))}
          scopeLabel={meta.region}
        />

        {/* Starter Trio */}
        <section>
          <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight mb-6">
            {meta.region} Starter Trio
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {starters.map((s) => (
              <Link
                key={s.id}
                href={`/tools/fusion-generator?head=${s.id}&body=6`}
                prefetch={false}
                className="glass-card glass-card-hover p-6 flex items-center gap-4"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getOfficialArtworkUrl(s.id)}
                  alt={`${s.name} starter artwork`}
                  width={80}
                  height={80}
                  loading="lazy"
                  className="w-20 h-20 object-contain flex-shrink-0"
                />
                <div>
                  <p className="text-xs font-mono text-slate-300">
                    #{String(s.id).padStart(4, "0")}
                  </p>
                  <h3 className="text-xl font-black text-lab-text mb-1">{s.name}</h3>
                  <div className="flex gap-1.5 mb-2">
                    {s.types.map((t) => (
                      <span
                        key={t}
                        className={`text-[9px] font-black uppercase text-white px-2 py-0.5 rounded bg-type-${t}`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs font-mono text-lab-accent">
                    BST {computeBst(s.stats)} · Fuse <ArrowRight className="w-3 h-3 inline" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Strongest Species in Generation */}
        <section>
          <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight mb-6 flex items-center gap-2">
            <Crown className="w-6 h-6 text-lab-accent" />
            Strongest {meta.region} Pokémon by BST
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.top12.map((s) => (
              <Link
                key={s.id}
                href={`/tools/fusion-generator?head=${s.id}&body=${starters[0]?.id ?? 6}`}
                prefetch={false}
                className="glass-card glass-card-hover p-4 flex items-center gap-4"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getOfficialArtworkUrl(s.id)}
                  alt={`${s.name} artwork`}
                  width={64}
                  height={64}
                  loading="lazy"
                  className="w-16 h-16 object-contain flex-shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-mono text-slate-300">
                    #{String(s.id).padStart(4, "0")} {s.isLegendary ? "· Legendary" : s.isMythical ? "· Mythical" : ""}
                  </p>
                  <h3 className="font-black text-base text-lab-text truncate">{s.name}</h3>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    {s.types.map((t) => (
                      <span
                        key={t}
                        className={`text-[9px] font-black uppercase text-white px-2 py-0.5 rounded bg-type-${t}`}
                      >
                        {t}
                      </span>
                    ))}
                    <span className="text-[11px] font-mono text-lab-accent ml-1">
                      BST {computeBst(s.stats)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Regional Type Distribution */}
        <section className="glass-card p-6">
          <h2 className="text-xl font-black text-lab-text uppercase tracking-tight mb-4">
            {meta.region} Type Distribution
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.typeCounts.map(({ type, count }) => (
              <Link
                key={type}
                href={`/types/${type}`}
                prefetch={false}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase text-white bg-type-${type} hover:opacity-90`}
              >
                {type} ({count})
              </Link>
            ))}
          </div>
        </section>

        {/* Cross-Links */}
        <section className="pt-8 border-t border-white/10 space-y-6">
          <div>
            <h2 className="text-sm font-black uppercase tracking-widest text-lab-accent mb-4 flex items-center gap-2">
              <Globe className="w-4 h-4" /> Explore Other Generations
            </h2>
            <div className="flex flex-wrap gap-2">
              {siblings.map((s) => (
                <Link
                  key={s.slug}
                  href={`/generations/${s.slug}`}
                  prefetch={false}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 border border-white/10 text-slate-200 hover:border-lab-accent hover:text-lab-accent transition-colors"
                >
                  Gen {s.gen} · {s.region} ({s.dexRange})
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/fusions"
              prefetch={false}
              className="lab-button lab-button-outline text-xs uppercase tracking-wider"
            >
              <Dna className="w-4 h-4" /> Fusion Encyclopedia
            </Link>
            <Link
              href={`/types/${TYPE_META[0].id}`}
              prefetch={false}
              className="lab-button lab-button-outline text-xs uppercase tracking-wider"
            >
              Browse All 18 Type Hubs
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
