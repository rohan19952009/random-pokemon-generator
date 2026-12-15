import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Dna, Layers, ShieldAlert, ShieldCheck, Swords } from "lucide-react";
import ScopedGeneratorWidget from "@/components/ScopedGeneratorWidget";
import { computeBst, getOfficialArtworkUrl } from "@/lib/fusion-engine";
import { TYPE_META, GENERATION_META, getSpeciesByType, getTypeMeta } from "@/lib/pseo-data";

export function generateStaticParams() {
  return TYPE_META.map((t) => ({ type: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const meta = getTypeMeta(type);
  if (!meta) return {};
  const data = getSpeciesByType(meta.id);

  return {
    title: `${meta.name} Type Pokémon Generator, Top Stats & Fusions (${data.count} Species)`,
    description: `Generate random ${meta.name}-type Pokémon from all ${data.count} Gen 1–9 species. View ${meta.name} weaknesses, resistances, strongest BST leaders, and top Infinite & Cross-Gen fusions.`,
    alternates: {
      canonical: `https://randompokemongenerator.info/types/${meta.id}`,
    },
    openGraph: {
      title: `${meta.name} Type Pokémon Hub (${data.count} Species) | Random Pokemon Generator`,
      description: `All ${data.count} ${meta.name}-type Pokémon across Kanto–Paldea with type charts, average BST (${data.avgBst}), and recommended fusions.`,
      url: `https://randompokemongenerator.info/types/${meta.id}`,
    },
  };
}

export default async function TypeHubPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const meta = getTypeMeta(type);
  if (!meta) notFound();

  const data = getSpeciesByType(meta.id);
  const siblings = TYPE_META.filter((t) => t.id !== meta.id);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${meta.name} Type Pokémon Hub — Generator, Type Chart & Fusions`,
      url: `https://randompokemongenerator.info/types/${meta.id}`,
      description: meta.strategySummary,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://randompokemongenerator.info/" },
        { "@type": "ListItem", position: 2, name: "Pokémon Types", item: "https://randompokemongenerator.info/types" },
        { "@type": "ListItem", position: 3, name: `${meta.name} Type`, item: `https://randompokemongenerator.info/types/${meta.id}` },
      ],
    },
  ];

  return (
    <div className="w-full pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero + AEO Direct Answer Box */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300 mb-6">
            <Link href="/" prefetch={false} className="hover:text-lab-accent">
              Home
            </Link>
            <span>/</span>
            <Link href="/types" prefetch={false} className="hover:text-lab-accent">
              Types
            </Link>
            <span>/</span>
            <span className="text-lab-accent font-bold">{meta.name}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span
              className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase text-white bg-type-${meta.id}`}
            >
              {meta.name} Type
            </span>
            <span className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs font-mono text-slate-300">
              {data.count} Pokémon · Avg BST {data.avgBst}
            </span>
            <span className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs font-mono text-slate-300">
              {data.ifVaultCount} IF Vault Sprites
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase italic mb-5">
            {meta.name} Type <span className="text-lab-accent text-glow">Pokémon Hub</span>
          </h1>

          {/* Extractable AEO / GEO Direct Answer Summary */}
          <div className="glass-card p-6 border-lab-accent/25 bg-white/[0.02] max-w-4xl">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-lab-accent mb-2">
              {meta.name} Typing Quick Brief
            </p>
            <p className="text-base text-slate-200 leading-relaxed">
              There are <strong>{data.count} {meta.name}-type Pokémon</strong> across Generations 1 through 9 (including {data.legendaryCount} Legendary &amp; Mythical species), averaging <strong>{data.avgBst} Base Stat Total (BST)</strong>. {meta.strategySummary}
            </p>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-12">
        {/* Interactive Scoped Picker */}
        <ScopedGeneratorWidget
          species={data.list.map((s) => ({
            id: s.id,
            name: s.name,
            gen: s.gen,
            types: s.types,
            bst: computeBst(s.stats),
          }))}
          scopeLabel={meta.name}
        />

        {/* Offensive & Defensive Type Effectiveness */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h2 className="text-lg font-black text-lab-text uppercase tracking-tight mb-4 flex items-center gap-2">
              <Swords className="w-5 h-5 text-lab-accent" />
              Offensive Coverage ({meta.name} Attacks)
            </h2>
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs font-bold text-emerald-300 mb-2">2× Super Effective Against</p>
                {meta.strongAgainst.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {meta.strongAgainst.map((t) => (
                      <Link
                        key={t}
                        href={`/types/${t}`}
                        prefetch={false}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                      >
                        {t}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs">Hits all non-immune types for neutral damage</p>
                )}
              </div>

              <div>
                <p className="text-xs font-bold text-amber-300 mb-2">½× Resisted By</p>
                <div className="flex flex-wrap gap-1.5">
                  {meta.weakAgainst.map((t) => (
                    <Link
                      key={t}
                      href={`/types/${t}`}
                      prefetch={false}
                      className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              </div>

              {meta.noEffectAgainst.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-rose-300 mb-2">0× No Effect Against</p>
                  <div className="flex flex-wrap gap-1.5">
                    {meta.noEffectAgainst.map((t) => (
                      <Link
                        key={t}
                        href={`/types/${t}`}
                        prefetch={false}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                      >
                        {t}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="text-lg font-black text-lab-text uppercase tracking-tight mb-4 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-300" />
              Defensive Matchups ({meta.name} Defenders)
            </h2>
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs font-bold text-rose-300 mb-2">2× Weak To</p>
                <div className="flex flex-wrap gap-1.5">
                  {data.matchups.weak.map((t) => (
                    <Link
                      key={t}
                      href={`/types/${t}`}
                      prefetch={false}
                      className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-emerald-300 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> ½× Resists
                </p>
                {data.matchups.resist.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {data.matchups.resist.map((t) => (
                      <Link
                        key={t}
                        href={`/types/${t}`}
                        prefetch={false}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                      >
                        {t}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs">No built-in ½× resistances</p>
                )}
              </div>

              {data.matchups.immune.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-lab-accent mb-2">0× Immune To</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.matchups.immune.map((t) => (
                      <Link
                        key={t}
                        href={`/types/${t}`}
                        prefetch={false}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                      >
                        {t}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Top 12 Strongest Species by BST */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight">
              Strongest {meta.name} Pokémon by Base Stat Total
            </h2>
            <Link
              href="/tools/type-weakness"
              prefetch={false}
              className="text-xs font-black uppercase tracking-wider text-lab-accent inline-flex items-center gap-1 hover:underline"
            >
              Open Full Type Calculator <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.top12.map((s) => {
              const bst = computeBst(s.stats);
              return (
                <Link
                  key={s.id}
                  href={`/tools/fusion-generator?head=${s.id}&body=6`}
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
                      #{String(s.id).padStart(4, "0")} · Gen {s.gen}
                    </p>
                    <h3 className="font-black text-base text-lab-text truncate">
                      {s.name}
                    </h3>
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
                        BST {bst}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recommended Type Fusions */}
        <section>
          <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight mb-6 flex items-center gap-2">
            <Dna className="w-6 h-6 text-lab-accent" />
            Recommended {meta.name} Pokémon Fusions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {data.recommendedFusions.map((f) => (
              <Link
                key={`${f.head.id}-${f.body.id}`}
                href={`/tools/fusion-generator?head=${f.head.id}&body=${f.body.id}`}
                prefetch={false}
                className="glass-card glass-card-hover p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-[10px] font-mono text-lab-accent mb-1">
                    {f.head.name} × {f.body.name}
                  </p>
                  <h3 className="text-2xl font-black text-lab-text italic mb-3">
                    {f.fusedName}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {f.fusedTypes.map((t) => (
                      <span
                        key={t}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-0.5 rounded bg-type-${t}`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-slate-300">
                    Role: <strong>{f.role}</strong> · Tier {f.stats.tier} (BST {f.stats.bst})
                  </p>
                </div>
                <span className="text-xs font-black text-lab-accent uppercase tracking-wider inline-flex items-center gap-1">
                  Launch Fusion Sprite <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Internal Navigation Silos */}
        <section className="pt-8 border-t border-white/10 space-y-6">
          <div>
            <h2 className="text-sm font-black uppercase tracking-widest text-lab-accent mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4" /> Browse All Other Pokémon Types
            </h2>
            <div className="flex flex-wrap gap-2">
              {siblings.map((s) => (
                <Link
                  key={s.id}
                  href={`/types/${s.id}`}
                  prefetch={false}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase text-white bg-type-${s.id} hover:opacity-90 transition-opacity`}
                >
                  {s.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-300 mb-3">
              Explore by Generation
            </h2>
            <div className="flex flex-wrap gap-2">
              {GENERATION_META.map((g) => (
                <Link
                  key={g.slug}
                  href={`/generations/${g.slug}`}
                  prefetch={false}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/5 border border-white/10 text-slate-200 hover:border-lab-accent hover:text-lab-accent transition-colors"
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
