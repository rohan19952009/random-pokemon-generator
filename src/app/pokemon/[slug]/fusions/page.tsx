import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Dna, ShieldCheck, Sparkles, Swords, Zap } from "lucide-react";
import {
  computeBst,
  computeDefensiveMatchups,
  getCustomFusionSpriteUrl,
  getOfficialArtworkUrl,
  hasOfficialIfFusion,
} from "@/lib/fusion-engine";
import { GENERATION_META } from "@/lib/pseo-data";
import {
  PILOT_PARENT_IDS,
  getPartnerSuggestionsForParent,
  getPilotPairBySlugs,
  getPilotParentEntries,
} from "@/lib/seo-registry";
import {
  buildBreadcrumbJsonLd,
  buildImageObjectJsonLd,
  buildPageMetadata,
  getSlugBySpeciesId,
  getSpeciesBySlug,
  withArticle,
} from "@/lib/seo-utils";

export function generateStaticParams() {
  return getPilotParentEntries().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const species = getSpeciesBySlug(slug);
  if (!species || !PILOT_PARENT_IDS.includes(species.id)) return {};
  const bst = computeBst(species.stats);

  return buildPageMetadata({
    title: `${species.name} Fusions — Best Partners, Stats & Sprites`,
    description: `Explore ${species.name} (#${String(species.id).padStart(4, "0")}) Pokémon fusions (${species.types.join("/")}, BST ${bst}). Compare top Head and Body partners, custom sprites, and matchups.`,
    path: `/pokemon/${slug}/fusions`,
    ogTitle: `${species.name} Fusions Hub — Partners & Stats`,
    keywords: [
      `${species.name.toLowerCase()} fusion`,
      `${species.name.toLowerCase()} fusions`,
      `best ${species.name.toLowerCase()} fusion`,
    ],
  });
}

export default async function ParentPokemonFusionHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const species = getSpeciesBySlug(slug);
  if (!species || !PILOT_PARENT_IDS.includes(species.id)) notFound();

  const canonicalSlug = getSlugBySpeciesId(species.id) ?? slug;
  const bst = computeBst(species.stats);
  const genMeta = GENERATION_META.find((g) => g.gen === species.gen);
  const defensive = computeDefensiveMatchups(species.types);
  const partners = getPartnerSuggestionsForParent(species);
  const artUrl = getOfficialArtworkUrl(species.id);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${species.name} Fusions — Best Partners, Stats & Sprites`,
      url: `https://randompokemongenerator.info/pokemon/${canonicalSlug}/fusions`,
      description: `Detailed Head and Body Pokémon fusion breakdown for ${species.name} (${species.types.join("/")} typing, Gen ${species.gen}, Base Stat Total ${bst}).`,
    },
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Pokémon Directory", path: "/pokemon" },
      { name: `${species.name} Fusions`, path: `/pokemon/${canonicalSlug}/fusions` },
    ]),
    buildImageObjectJsonLd({
      url: artUrl,
      name: `${species.name} Official Artwork`,
      caption: `${species.name} (#${String(species.id).padStart(4, "0")}) artwork used as base parent for fusion generation.`,
      creditText: "PokéAPI Official Artwork",
    }),
  ];

  const renderPartnerLink = (partnerId: number, partnerSlug: string, asHead: boolean) => {
    const hSlug = asHead ? canonicalSlug : partnerSlug;
    const bSlug = asHead ? partnerSlug : canonicalSlug;
    const curated = getPilotPairBySlugs(hSlug, bSlug);
    if (curated) return curated.route;
    return `/tools/fusion-generator#head=${asHead ? species.id : partnerId}&body=${asHead ? partnerId : species.id}`;
  };

  const otherHubs = getPilotParentEntries()
    .filter((p) => p.species.id !== species.id)
    .slice(0, 8);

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
            <Link href="/pokemon" prefetch={false} className="hover:text-lab-accent">
              Pokémon
            </Link>
            <span>/</span>
            <span className="text-lab-accent font-bold">{species.name} Fusions</span>
          </nav>

          <div className="glass-card p-6 md:p-10 border-lab-accent/25 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-center">
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={artUrl}
                alt={`${species.name} (#${String(species.id).padStart(4, "0")}) official artwork`}
                width={176}
                height={176}
                fetchPriority="high"
                className="w-40 h-40 object-contain"
              />
              <span className="text-[11px] font-mono text-slate-300 mt-2">
                #{String(species.id).padStart(4, "0")} · Gen {species.gen}
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {species.types.map((t) => (
                  <Link
                    key={t}
                    href={`/types/${t}`}
                    prefetch={false}
                    className={`px-3 py-1 rounded-lg text-xs font-black uppercase text-white bg-type-${t}`}
                  >
                    {t}
                  </Link>
                ))}
                {genMeta && (
                  <Link
                    href={`/generations/${genMeta.slug}`}
                    prefetch={false}
                    className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-slate-200 hover:border-lab-accent"
                  >
                    {genMeta.label}
                  </Link>
                )}
              </div>

              <h1 className="text-3xl md:text-5xl font-black text-lab-text tracking-tight uppercase italic mb-3">
                {species.name} <span className="text-lab-accent">Fusions Hub</span>
              </h1>

              <p className="text-sm md:text-base text-slate-200 leading-relaxed mb-5">
                {species.name} is {withArticle(`${species.types.join(" / ")} Pokémon`)} from {genMeta?.region ?? `Generation ${species.gen}`} with a {bst} Base Stat Total. When used as the <strong>Head</strong>, it emphasizes HP ({species.stats.hp}), Sp. Atk ({species.stats.spa}), Sp. Def ({species.stats.spd}), and primary {species.types[0].toUpperCase()} typing. When used as the <strong>Body</strong>, it emphasizes Attack ({species.stats.atk}), Defense ({species.stats.def}), and Speed ({species.stats.spe}).
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/tools/fusion-generator#head=${species.id}&body=${species.id === 6 ? 25 : 6}`}
                  prefetch={false}
                  className="lab-button lab-button-primary text-xs uppercase tracking-wider"
                >
                  <Dna className="w-4 h-4" />
                  <span>Fuse {species.name} Live</span>
                </Link>
                <Link
                  href="/how-it-works"
                  prefetch={false}
                  className="lab-button lab-button-outline text-xs uppercase tracking-wider"
                >
                  <span>Formula &amp; Rules</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-12">
        {/* Base Stats & Head/Body Mechanics */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-6 border-white/10">
            <h2 className="text-lg font-black text-lab-text uppercase tracking-tight mb-4 flex items-center gap-2">
              <Swords className="w-4 h-4 text-lab-accent" />
              <span>Base Stats &amp; Fusion Weights (BST {bst})</span>
            </h2>
            <div className="space-y-2.5 text-xs">
              {[
                ["HP", species.stats.hp, "2/3 when Head"],
                ["Attack", species.stats.atk, "2/3 when Body"],
                ["Defense", species.stats.def, "2/3 when Body"],
                ["Sp. Atk", species.stats.spa, "2/3 when Head"],
                ["Sp. Def", species.stats.spd, "2/3 when Head"],
                ["Speed", species.stats.spe, "2/3 when Body"],
              ].map(([label, val, note]) => (
                <div key={String(label)} className="grid grid-cols-[75px_42px_1fr_105px] items-center gap-2">
                  <span className="font-bold text-slate-200">{label}</span>
                  <span className="font-mono text-lab-accent font-bold">{val}</span>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-lab-accent rounded-full"
                      style={{ width: `${Math.min(100, Math.round((Number(val) / 180) * 100))}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-300 text-right">{note}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6 border-white/10 space-y-4">
            <h2 className="text-lg font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-lab-accent" />
              <span>Typing &amp; Infinite Fusion Coverage</span>
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {species.ifId
                ? `${species.name} is mapped inside the Infinite Fusion 494-species pixel sprite vault (IF ID #${species.ifId}), unlocking community pixel art across eligible partners plus full Canvas Fusion rendering for Gen 1–9.`
                : `${species.name} originates from outside the classic Infinite Fusion 494 base dex, so all ${species.name} pairings render dynamically via our client-side Canvas Fusion Engine across all 1,025 Gen 1–9 species.`}
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                <p className="font-bold text-rose-300 mb-1">Weak Against (2×/4×)</p>
                <p className="uppercase text-slate-200">
                  {[...defensive.quadWeak.map((t) => `${t} 4×`), ...defensive.weak.map((t) => `${t} 2×`)].join(", ") || "None"}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                <p className="font-bold text-emerald-300 mb-1">Resists / Immune</p>
                <p className="uppercase text-slate-200">
                  {[...defensive.immune.map((t) => `${t} 0×`), ...defensive.resist, ...defensive.quadResist].slice(0, 8).join(", ") || "None"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Highest Stat Partners */}
        <section className="glass-card p-6 md:p-8 border-white/10 below-fold-section">
          <h2 className="text-xl md:text-2xl font-black text-lab-text uppercase tracking-tight mb-2">
            Highest Base Stat Total {species.name} Fusion Partners
          </h2>
          <p className="text-xs text-slate-300 mb-5">
            Ranked objectively by calculated weighted Base Stat Total across Head and Body configurations (note: high BST favors Legendaries and Pseudo-Legendaries; tactical role and weaknesses also shape battle viability).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {partners.highestBst.map(({ partner, partnerSlug, asHeadStats, asBodyStats, asHeadTypes, asBodyTypes }) => {
              const preferHead = asHeadStats.bst >= asBodyStats.bst;
              const bestStats = preferHead ? asHeadStats : asBodyStats;
              const bestTypes = preferHead ? asHeadTypes : asBodyTypes;
              const href = renderPartnerLink(partner.id, partnerSlug, preferHead);
              const showCustom = hasOfficialIfFusion(species, partner) && species.ifId && partner.ifId;
              const sprite = showCustom
                ? getCustomFusionSpriteUrl(
                    preferHead ? species.ifId! : partner.ifId!,
                    preferHead ? partner.ifId! : species.ifId!
                  )
                : getOfficialArtworkUrl(partner.id);
              return (
                <Link
                  key={partner.id}
                  href={href}
                  prefetch={false}
                  className="rounded-2xl bg-white/[0.03] border border-white/10 hover:border-lab-accent/50 p-4 flex items-center gap-4 transition-colors group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sprite}
                    alt={`${species.name} + ${partner.name} fusion preview`}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="w-16 h-16 object-contain shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-lab-text group-hover:text-lab-accent truncate">
                      {preferHead ? `${species.name} + ${partner.name}` : `${partner.name} + ${species.name}`}
                    </p>
                    <p className="text-[11px] uppercase text-slate-300">
                      {bestTypes.join(" / ")} · BST {bestStats.bst}
                    </p>
                    <p className="text-[11px] text-lab-accent font-mono mt-0.5">
                      {preferHead ? `${species.name} Head` : `${species.name} Body`} · Spe {bestStats.spe}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-lab-accent shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Fastest Speed Partners */}
        <section className="glass-card p-6 md:p-8 border-white/10 below-fold-section">
          <h2 className="text-xl md:text-2xl font-black text-lab-text uppercase tracking-tight mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-lab-accent" />
            <span>Fastest Speed {species.name} Combinations</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {partners.fastest.map(({ partner, partnerSlug, asHeadStats, asBodyStats, asHeadTypes, asBodyTypes }) => {
              const preferHead = asHeadStats.spe >= asBodyStats.spe;
              const bestStats = preferHead ? asHeadStats : asBodyStats;
              const bestTypes = preferHead ? asHeadTypes : asBodyTypes;
              const href = renderPartnerLink(partner.id, partnerSlug, preferHead);
              return (
                <Link
                  key={`fast-${partner.id}`}
                  href={href}
                  prefetch={false}
                  className="rounded-xl bg-white/[0.03] border border-white/10 hover:border-lab-accent/50 p-4 flex items-center justify-between transition-colors group"
                >
                  <div>
                    <p className="text-sm font-black text-lab-text group-hover:text-lab-accent">
                      {preferHead ? `${species.name} / ${partner.name}` : `${partner.name} / ${species.name}`}
                    </p>
                    <p className="text-xs text-slate-300 uppercase">
                      {bestTypes.join(" / ")} · BST {bestStats.bst}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-lab-accent/10 text-lab-accent font-mono text-xs font-bold">
                    {bestStats.spe} SPE
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Related Hubs */}
        <section className="glass-card p-6 border-white/10 below-fold-section">
          <h2 className="text-lg font-black text-lab-text uppercase tracking-tight mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-lab-accent" />
            <span>Explore More Pokémon Fusion Hubs</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {otherHubs.map((hub) => (
              <Link
                key={hub.slug}
                href={hub.route}
                prefetch={false}
                className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:border-lab-accent hover:text-lab-accent"
              >
                {hub.species.name} Fusions
              </Link>
            ))}
            <Link
              href="/pokemon"
              prefetch={false}
              className="px-3.5 py-2 rounded-xl bg-lab-accent/10 border border-lab-accent/30 text-xs font-bold text-lab-accent"
            >
              View All 1,025 Pokémon
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
