import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftRight, ArrowRight, Dna, ShieldCheck, Swords } from "lucide-react";
import {
  computeBattleRole,
  computeCombinedAbilities,
  computeDefensiveMatchups,
  computeFusedStats,
  computeFusedTypes,
  fuseSpeciesName,
  getCustomFusionSpriteUrl,
  getOfficialArtworkUrl,
  hasOfficialIfFusion,
} from "@/lib/fusion-engine";
import {
  PILOT_FUSION_PAIRS,
  PILOT_PARENT_IDS,
  getPilotPairBySlugs,
} from "@/lib/seo-registry";
import {
  buildBreadcrumbJsonLd,
  buildImageObjectJsonLd,
  buildPageMetadata,
  withArticle,
} from "@/lib/seo-utils";

export function generateStaticParams() {
  return PILOT_FUSION_PAIRS.map((p) => ({
    head: p.headSlug,
    body: p.bodySlug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ head: string; body: string }>;
}): Promise<Metadata> {
  const { head: headSlug, body: bodySlug } = await params;
  const pair = getPilotPairBySlugs(headSlug, bodySlug);
  if (!pair) return {};

  const { head, body, fusedName } = pair;
  const stats = computeFusedStats(head, body);
  const fusedTypes = computeFusedTypes(head.types, body.types);
  const reverseName = fuseSpeciesName(body.name, head.name);
  const ogSprite =
    hasOfficialIfFusion(head, body) && head.ifId && body.ifId
      ? getCustomFusionSpriteUrl(head.ifId, body.ifId)
      : getOfficialArtworkUrl(head.id);

  return buildPageMetadata({
    title: `${head.name} + ${body.name} Fusion — ${fusedName} Stats & Sprites`,
    description: `Explore ${fusedName} (${head.name} Head + ${body.name} Body), ${withArticle(`${fusedTypes.join(" / ")} fusion`)} with ${stats.bst} BST. Compare sprites and stats against ${reverseName}.`,
    path: `/fusion/${pair.headSlug}/${pair.bodySlug}`,
    ogTitle: `${fusedName} (${head.name} + ${body.name}) Pokémon Fusion`,
    ogImage: ogSprite,
    keywords: [
      `${head.name.toLowerCase()} ${body.name.toLowerCase()} fusion`,
      fusedName.toLowerCase(),
      `${head.name.toLowerCase()} plus ${body.name.toLowerCase()}`,
    ],
  });
}

export default async function FusionDetailPage({
  params,
}: {
  params: Promise<{ head: string; body: string }>;
}) {
  const { head: headSlug, body: bodySlug } = await params;
  const pair = getPilotPairBySlugs(headSlug, bodySlug);
  if (!pair) notFound();

  const { head, body, fusedName, note } = pair;
  const isSelfFusion = head.id === body.id;
  const stats = computeFusedStats(head, body);
  const role = computeBattleRole(stats);
  const fusedTypes = computeFusedTypes(head.types, body.types);
  const abilities = computeCombinedAbilities(head, body);
  const defensive = computeDefensiveMatchups(fusedTypes);

  const reverseStats = computeFusedStats(body, head);
  const reverseTypes = computeFusedTypes(body.types, head.types);
  const reverseName = fuseSpeciesName(body.name, head.name);
  const reverseCurated = !isSelfFusion ? getPilotPairBySlugs(pair.bodySlug, pair.headSlug) : undefined;
  const reverseHref = reverseCurated
    ? reverseCurated.route
    : `/tools/fusion-generator?head=${body.id}&body=${head.id}`;

  const isCustomVault = hasOfficialIfFusion(head, body) && Boolean(head.ifId && body.ifId);
  const primaryImage = isCustomVault
    ? getCustomFusionSpriteUrl(head.ifId!, body.ifId!)
    : getOfficialArtworkUrl(head.id);
  const imageAlt = isCustomVault
    ? `${fusedName} custom Pokémon fusion sprite combining ${head.name} head and ${body.name} body`
    : `${head.name} artwork paired with ${body.name} for real-time Canvas Fusion synthesis`;

  const headHasHub = PILOT_PARENT_IDS.includes(head.id);
  const bodyHasHub = PILOT_PARENT_IDS.includes(body.id);

  const relatedFusions = PILOT_FUSION_PAIRS.filter(
    (p) =>
      p.route !== pair.route &&
      (p.head.id === head.id || p.body.id === body.id || p.head.id === body.id || p.body.id === head.id)
  ).slice(0, 6);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${head.name} + ${body.name} Fusion (${fusedName})`,
      url: `https://randompokemongenerator.info${pair.route}`,
      description: `${fusedName} combines ${head.name} (Head) and ${body.name} (Body) into ${withArticle(`${fusedTypes.join(" / ")} fusion`)} with a ${stats.bst} Base Stat Total.`,
    },
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Pokémon Directory", path: "/pokemon" },
      ...(headHasHub
        ? [{ name: `${head.name} Fusions`, path: `/pokemon/${pair.headSlug}/fusions` }]
        : []),
      { name: fusedName, path: pair.route },
    ]),
    buildImageObjectJsonLd({
      url: primaryImage,
      name: `${fusedName} (${head.name} + ${body.name})`,
      caption: imageAlt,
      creditText: isCustomVault
        ? "Infinite Fusion Community Sprite Vault"
        : "PokéAPI Official Artwork + Canvas Fusion Engine",
    }),
  ];

  const statRows = [
    { label: "HP", key: "hp" as const, val: stats.hp, rev: reverseStats.hp },
    { label: "Attack", key: "atk" as const, val: stats.atk, rev: reverseStats.atk },
    { label: "Defense", key: "def" as const, val: stats.def, rev: reverseStats.def },
    { label: "Sp. Atk", key: "spa" as const, val: stats.spa, rev: reverseStats.spa },
    { label: "Sp. Def", key: "spd" as const, val: stats.spd, rev: reverseStats.spd },
    { label: "Speed", key: "spe" as const, val: stats.spe, rev: reverseStats.spe },
  ];

  return (
    <div className="w-full pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-6">
            <Link href="/" prefetch={false} className="hover:text-lab-accent">
              Home
            </Link>
            <span>/</span>
            <Link href="/pokemon" prefetch={false} className="hover:text-lab-accent">
              Pokémon
            </Link>
            <span>/</span>
            {headHasHub && (
              <>
                <Link
                  href={`/pokemon/${pair.headSlug}/fusions`}
                  prefetch={false}
                  className="hover:text-lab-accent"
                >
                  {head.name} Fusions
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-lab-accent font-bold">{fusedName}</span>
          </nav>

          <div className="glass-card p-6 md:p-10 border-lab-accent/25 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-center">
            <figure className="rounded-2xl bg-white/[0.04] border border-white/10 p-5 flex flex-col items-center text-center">
              {isCustomVault ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={primaryImage}
                  alt={imageAlt}
                  width={192}
                  height={192}
                  fetchPriority="high"
                  className="w-44 h-44 object-contain"
                />
              ) : (
                <div className="flex items-center justify-center gap-2 py-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getOfficialArtworkUrl(head.id)}
                    alt={`${head.name} Head parent artwork`}
                    width={96}
                    height={96}
                    fetchPriority="high"
                    className="w-24 h-24 object-contain"
                  />
                  <span className="text-xl font-black text-lab-accent">+</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getOfficialArtworkUrl(body.id)}
                    alt={`${body.name} Body parent artwork`}
                    width={96}
                    height={96}
                    className="w-24 h-24 object-contain"
                  />
                </div>
              )}
              <figcaption className="text-[11px] text-slate-300 mt-3 leading-snug">
                {isCustomVault
                  ? `IF Vault Sprite (#${head.ifId}.${body.ifId}) · Community Pixel Art`
                  : `Gen ${Math.max(head.gen, body.gen)} Pair · Live Canvas Fusion Synthesis Available`}
              </figcaption>
            </figure>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {fusedTypes.map((t) => (
                  <Link
                    key={t}
                    href={`/types/${t}`}
                    prefetch={false}
                    className={`px-3 py-1 rounded-lg text-xs font-black uppercase text-white bg-type-${t}`}
                  >
                    {t}
                  </Link>
                ))}
                <span className="px-3 py-1 rounded-full bg-lab-accent/15 border border-lab-accent/30 text-xs font-bold text-lab-accent">
                  {stats.tier} · {role}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-slate-200">
                  BST {stats.bst}
                </span>
              </div>

              <h1 className="text-3xl md:text-5xl font-black text-lab-text tracking-tight uppercase italic mb-3">
                {head.name} + {body.name} Fusion:{" "}
                <span className="text-lab-accent">{fusedName}</span>
              </h1>

              <p className="text-sm md:text-base text-slate-200 leading-relaxed mb-5">
                {fusedName} ({head.name} Head + {body.name} Body) is{" "}
                {withArticle(`${fusedTypes.join(" / ")} fusion`)} classified as{" "}
                {withArticle(`${stats.tier}`)} {role.toLowerCase()} with a combined Base Stat Total of{" "}
                <strong>{stats.bst}</strong>. {note}
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/tools/fusion-generator?head=${head.id}&body=${body.id}`}
                  prefetch={false}
                  className="lab-button lab-button-primary text-xs uppercase tracking-wider"
                >
                  <Dna className="w-4 h-4" />
                  <span>Generate &amp; Customize {fusedName}</span>
                </Link>
                {!isSelfFusion && (
                  <Link
                    href={reverseHref}
                    prefetch={false}
                    className="lab-button lab-button-outline text-xs uppercase tracking-wider"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                    <span>Compare Reverse: {reverseName}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-12">
        {/* Stats + Forward vs Reverse Comparison */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-6 border-white/10">
            <h2 className="text-xl font-black text-lab-text uppercase tracking-tight mb-4 flex items-center gap-2">
              <Swords className="w-4 h-4 text-lab-accent" />
              <span>{fusedName} Base Stats &amp; Reverse Delta</span>
            </h2>
            <div className="space-y-3 text-xs">
              {statRows.map((row) => {
                const diff = row.val - row.rev;
                return (
                  <div key={row.key} className="grid grid-cols-[75px_42px_1fr_92px] items-center gap-2">
                    <span className="font-bold text-slate-200">{row.label}</span>
                    <span className="font-mono text-lab-accent font-bold">{row.val}</span>
                    <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-lab-accent rounded-full"
                        style={{ width: `${Math.min(100, Math.round((row.val / 180) * 100))}%` }}
                      />
                    </div>
                    <span className="text-right font-mono text-[11px] text-slate-300">
                      {isSelfFusion
                        ? "Mirror"
                        : diff === 0
                          ? `= ${reverseName}`
                          : diff > 0
                            ? `+${diff} vs Rev`
                            : `${diff} vs Rev`}
                    </span>
                  </div>
                );
              })}
              <div className="pt-3 border-t border-white/10 flex items-center justify-between font-bold text-sm">
                <span>Base Stat Total</span>
                <span className="font-mono text-lab-accent">
                  {stats.bst} {!isSelfFusion ? `(Reverse ${reverseName}: ${reverseStats.bst})` : ""}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 border-white/10 space-y-5">
            <h2 className="text-xl font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-lab-accent" />
              <span>Typing, Matchups &amp; Abilities</span>
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                <p className="font-bold text-rose-300 mb-1">Weaknesses</p>
                <p className="uppercase text-slate-200">
                  {[...defensive.quadWeak.map((t) => `${t} (4×)`), ...defensive.weak.map((t) => `${t} (2×)`)].join(", ") || "None"}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                <p className="font-bold text-emerald-300 mb-1">Resistances &amp; Immunities</p>
                <p className="uppercase text-slate-200">
                  {[
                    ...defensive.immune.map((t) => `${t} (0×)`),
                    ...defensive.quadResist.map((t) => `${t} (0.25×)`),
                    ...defensive.resist.map((t) => `${t} (0.5×)`),
                  ].join(", ") || "None"}
                </p>
              </div>
            </div>

            <div className="text-xs space-y-2">
              <p className="text-slate-200">
                <strong className="text-lab-accent">Possible Standard Abilities:</strong>{" "}
                <span className="capitalize">{abilities.standard.join(", ") || "None"}</span>
              </p>
              {abilities.hidden.length > 0 && (
                <p className="text-slate-200">
                  <strong className="text-lab-accent">Hidden Abilities:</strong>{" "}
                  <span className="capitalize">{abilities.hidden.join(", ")}</span>
                </p>
              )}
              {!isSelfFusion && (
                <p className="text-slate-300 pt-2 border-t border-white/10">
                  Switching Head and Body produces <strong>{reverseName}</strong> ({reverseTypes.join(" / ")} typing, {reverseStats.bst} BST).{" "}
                  <Link href={reverseHref} prefetch={false} className="text-lab-accent hover:underline font-bold">
                    Inspect {reverseName} →
                  </Link>
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Parent Hubs + Related Fusions */}
        <section className="glass-card p-6 md:p-8 border-white/10 below-fold-section">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className="text-xl font-black text-lab-text uppercase tracking-tight">
              Parent Hubs &amp; Related Combinations
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {headHasHub && (
                <Link
                  href={`/pokemon/${pair.headSlug}/fusions`}
                  prefetch={false}
                  className="px-3 py-1.5 rounded-lg bg-lab-accent/10 border border-lab-accent/30 text-lab-accent font-bold"
                >
                  All {head.name} Fusions
                </Link>
              )}
              {bodyHasHub && body.id !== head.id && (
                <Link
                  href={`/pokemon/${pair.bodySlug}/fusions`}
                  prefetch={false}
                  className="px-3 py-1.5 rounded-lg bg-lab-accent/10 border border-lab-accent/30 text-lab-accent font-bold"
                >
                  All {body.name} Fusions
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {relatedFusions.map((rel) => (
              <Link
                key={rel.route}
                href={rel.route}
                prefetch={false}
                className="rounded-xl bg-white/[0.03] border border-white/10 hover:border-lab-accent/50 p-3.5 flex items-center justify-between gap-3 transition-colors group"
              >
                <div>
                  <p className="text-sm font-black text-lab-text group-hover:text-lab-accent">
                    {rel.fusedName}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {rel.head.name} Head + {rel.body.name} Body
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-lab-accent shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
