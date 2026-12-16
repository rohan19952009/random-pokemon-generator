import {
  FUSION_SPECIES,
  computeBst,
  computeFusedStats,
  computeFusedTypes,
  fuseSpeciesName,
  getCustomFusionSpriteUrl,
  getOfficialArtworkUrl,
  getSpeciesById,
  hasOfficialIfFusion,
  type FusionSpecies,
} from "./fusion-engine";
import { GENERATION_META, TYPE_META, CURATED_FUSION_SHOWCASE } from "./pseo-data";
import { canonicalUrl, getSlugBySpeciesId } from "./seo-utils";

export type PublicationStatus =
  | "DRAFT"
  | "REVIEW_REQUIRED"
  | "INDEXABLE"
  | "NOINDEX"
  | "MERGED"
  | "RETIRED";

export type PageTemplate =
  | "home"
  | "directory"
  | "encyclopedia"
  | "tool"
  | "game"
  | "type_hub"
  | "generation_hub"
  | "parent_fusion_hub"
  | "fusion_detail"
  | "trust_doc";

export type SitemapFamily = "core" | "tools-games" | "hubs" | "fusions";

export interface SeoRegistryEntry {
  id: string;
  route: string;
  canonicalUrl: string;
  template: PageTemplate;
  sitemapFamily: SitemapFamily;
  primaryIntent:
    | "generator"
    | "calculator"
    | "image_discovery"
    | "informational"
    | "comparison"
    | "entertainment"
    | "combination";
  datasetVersion: string;
  calculationVersion: string;
  contentStatus: "verified" | "needs_review";
  artworkStatus: "if_custom_sprite" | "official_artwork" | "static_graphic" | "interactive_canvas";
  artworkCredit: string;
  imageUrl: string | null;
  headId: number | null;
  bodyId: number | null;
  lastModified: string;
  publicationStatus: PublicationStatus;
  relatedIds: string[];
}

export const DATASET_VERSION = "2026.12-gen9-1025";
export const CALCULATION_VERSION = "3.0-weighted-if";

export const PILOT_PARENT_IDS: number[] = [
  25,   // Pikachu
  6,    // Charizard
  150,  // Mewtwo
  94,   // Gengar
  133,  // Eevee
  197,  // Umbreon
  196,  // Espeon
  149,  // Dragonite
  130,  // Gyarados
  143,  // Snorlax
  9,    // Blastoise
  3,    // Venusaur
  248,  // Tyranitar
  384,  // Rayquaza
  282,  // Gardevoir
  448,  // Lucario
  445,  // Garchomp
  493,  // Arceus
  658,  // Greninja
  778,  // Mimikyu
  887,  // Dragapult
  959,  // Tinkaton
  1008, // Miraidon
  122,  // Mr. Mime (special-char slug regression case)
];

export interface FusionPairSeed {
  headId: number;
  bodyId: number;
  note: string;
}

const RAW_PILOT_PAIRS: FusionPairSeed[] = [
  // Core bidirectional high-demand pairs + regression pairs
  { headId: 25, bodyId: 6, note: "Classic mascot Electric/Flying hybrid pairing Pikachu's Special stats with Charizard's Speed." },
  { headId: 6, bodyId: 25, note: "Reverse mascot combination yielding Fire/Electric offensive typing with Charizard's bulky Special core." },
  { headId: 197, bodyId: 196, note: "Forward Umbreon/Espeon Eeveelution pairing combining Dark/Psychic coverage with balanced bulk." },
  { headId: 196, bodyId: 197, note: "Reverse Espeon/Umbreon Eeveelution pairing emphasizing Special Attack and Dark/Psychic synergy." },
  { headId: 150, bodyId: 6, note: "Kanto powerhouse pairing Mewtwo's Special Attack with Charizard's Flying body Speed." },
  { headId: 6, bodyId: 150, note: "Reverse Charizard/Mewtwo fusion shifting Attack and Speed weights onto Mewtwo's chassis." },
  { headId: 448, bodyId: 658, note: "Fan-favorite Fighting/Dark aura ninja combination blending Lucario and Greninja." },
  { headId: 658, bodyId: 448, note: "Reverse Greninja/Lucario combination highlighting Water/Steel defensive typing and high Speed." },
  { headId: 94, bodyId: 6, note: "Ghost/Flying special attacker combining Gengar's Special Attack with Charizard's wing-frame Speed." },
  { headId: 6, bodyId: 94, note: "Reverse Charizard/Gengar fusion pairing Fire/Poison typing with crisp Special Attack scaling." },
  { headId: 25, bodyId: 133, note: "Classic Kanto mascot duo pairing Pikachu's Speed and Electric STAB with Eevee's Normal versatility." },
  { headId: 133, bodyId: 25, note: "Reverse Eevee/Pikachu fusion shifting primary Normal typing with Electric coverage." },
  { headId: 384, bodyId: 6, note: "Sky-dragon powerhouse combining Rayquaza and Charizard into a pure Dragon/Flying apex attacker." },
  { headId: 6, bodyId: 384, note: "Reverse Charizard/Rayquaza pairing blending Fire/Flying offensive pressure with legendary stat weight." },
  { headId: 1008, bodyId: 6, note: "Cross-generation Gen 9 Miraidon + Gen 1 Charizard Electric/Flying synthesis showcase." },
  { headId: 132, bodyId: 433, note: "Ditto + Chingling cross-gen structural splice regression and Infinite Fusion vault showcase." },
  { headId: 122, bodyId: 94, note: "Special-character slug showcase uniting Mr. Mime (Psychic) and Gengar (Poison/Ghost)." },
  { headId: 29, bodyId: 25, note: "Unicode symbol slug showcase uniting Nidoran♀ (Poison) and Pikachu (Electric)." },
  { headId: 669, bodyId: 282, note: "Accented name slug showcase uniting Flabébé and Gardevoir in a pure Fairy special core." },
  { headId: 25, bodyId: 25, note: "Self-fusion showcase demonstrating how identical Head and Body parents preserve Pikachu's pure Electric core." },
  // Remaining showcase pairs from CURATED_FUSION_SHOWCASE
  ...CURATED_FUSION_SHOWCASE.map((item) => ({
    headId: item.head.id,
    bodyId: item.body.id,
    note: item.note,
  })),
];

// Deduplicate while preserving insertion order
const seenPairKeys = new Set<string>();
export const PILOT_FUSION_PAIRS: Array<{
  head: FusionSpecies;
  body: FusionSpecies;
  headSlug: string;
  bodySlug: string;
  route: string;
  fusedName: string;
  note: string;
}> = [];

for (const seed of RAW_PILOT_PAIRS) {
  const key = `${seed.headId}:${seed.bodyId}`;
  if (seenPairKeys.has(key)) continue;
  const head = getSpeciesById(seed.headId);
  const body = getSpeciesById(seed.bodyId);
  const headSlug = head ? getSlugBySpeciesId(head.id) : undefined;
  const bodySlug = body ? getSlugBySpeciesId(body.id) : undefined;
  if (!head || !body || !headSlug || !bodySlug) continue;
  seenPairKeys.add(key);
  PILOT_FUSION_PAIRS.push({
    head,
    body,
    headSlug,
    bodySlug,
    route: `/fusion/${headSlug}/${bodySlug}`,
    fusedName: fuseSpeciesName(head.name, body.name),
    note: seed.note,
  });
}

export function getPilotPairBySlugs(headSlug: string, bodySlug: string) {
  const hClean = headSlug.toLowerCase().trim();
  const bClean = bodySlug.toLowerCase().trim();
  return PILOT_FUSION_PAIRS.find((p) => p.headSlug === hClean && p.bodySlug === bClean);
}

export function getPilotParentEntries() {
  return PILOT_PARENT_IDS.map((id) => {
    const species = getSpeciesById(id);
    const slug = species ? getSlugBySpeciesId(species.id) : undefined;
    if (!species || !slug) return null;
    return { species, slug, route: `/pokemon/${slug}/fusions` };
  }).filter((item): item is NonNullable<typeof item> => Boolean(item));
}

export function getPartnerSuggestionsForParent(species: FusionSpecies) {
  const others = FUSION_SPECIES.filter((s) => s.id !== species.id);

  const scored = others.map((partner) => {
    const asHeadStats = computeFusedStats(species, partner);
    const asBodyStats = computeFusedStats(partner, species);
    const asHeadTypes = computeFusedTypes(species.types, partner.types);
    const asBodyTypes = computeFusedTypes(partner.types, species.types);
    const maxBst = Math.max(asHeadStats.bst, asBodyStats.bst);
    const maxSpe = Math.max(asHeadStats.spe, asBodyStats.spe);
    const hasCustom = hasOfficialIfFusion(species, partner);

    return {
      partner,
      partnerSlug: getSlugBySpeciesId(partner.id) ?? String(partner.id),
      asHeadStats,
      asBodyStats,
      asHeadTypes,
      asBodyTypes,
      maxBst,
      maxSpe,
      hasCustom,
      baseBst: computeBst(partner.stats),
    };
  });

  const highestBst = [...scored].sort((a, b) => b.maxBst - a.maxBst).slice(0, 6);
  const fastest = [...scored].sort((a, b) => b.maxSpe - a.maxSpe).slice(0, 6);
  const withCustomArt = [...scored]
    .filter((s) => s.hasCustom)
    .sort((a, b) => b.maxBst - a.maxBst)
    .slice(0, 6);

  return { highestBst, fastest, withCustomArt };
}

/**
 * Complete typed registry covering every indexable static URL in the application.
 * LastModified dates reflect genuine content/dataset milestones rather than daily deploy noise.
 */
export function buildSeoRegistry(): SeoRegistryEntry[] {
  const entries: SeoRegistryEntry[] = [
    {
      id: "core:home",
      route: "/",
      canonicalUrl: canonicalUrl("/"),
      template: "home",
      sitemapFamily: "core",
      primaryIntent: "generator",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "PokéAPI / Official Sprites",
      imageUrl: "https://randompokemongenerator.info/sprites/starter-1.webp",
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:fusion-generator", "core:pokemon", "core:fusions"],
    },
    {
      id: "core:pokemon",
      route: "/pokemon",
      canonicalUrl: canonicalUrl("/pokemon"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(25),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["core:types", "core:generations", "core:fusions"],
    },
    {
      id: "core:fusions",
      route: "/fusions",
      canonicalUrl: canonicalUrl("/fusions"),
      template: "encyclopedia",
      sitemapFamily: "core",
      primaryIntent: "combination",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI / Infinite Fusion Community",
      imageUrl: getOfficialArtworkUrl(6),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-15",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:fusion-generator", "core:pokemon"],
    },
    {
      id: "preset:nuzlocke",
      route: "/nuzlocke-generator",
      canonicalUrl: canonicalUrl("/nuzlocke-generator"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "generator",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(25),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:team-planner", "tool:type-weakness"],
    },
    {
      id: "preset:legendary",
      route: "/legendary-pokemon-generator",
      canonicalUrl: canonicalUrl("/legendary-pokemon-generator"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "generator",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(150),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:catch-rate", "type:dragon"],
    },
    {
      id: "preset:starter",
      route: "/starter-pokemon-generator",
      canonicalUrl: canonicalUrl("/starter-pokemon-generator"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "generator",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(1),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["preset:nuzlocke", "core:generations"],
    },
    {
      id: "preset:shiny",
      route: "/shiny-pokemon-generator",
      canonicalUrl: canonicalUrl("/shiny-pokemon-generator"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "image_discovery",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(384),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:shiny-odds", "core:pokemon"],
    },
    {
      id: "core:types",
      route: "/types",
      canonicalUrl: canonicalUrl("/types"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-15",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:type-weakness", "core:generations"],
    },
    {
      id: "core:generations",
      route: "/generations",
      canonicalUrl: canonicalUrl("/generations"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(1),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-15",
      publicationStatus: "INDEXABLE",
      relatedIds: ["core:types", "core:pokemon"],
    },
    {
      id: "core:tools",
      route: "/tools",
      canonicalUrl: canonicalUrl("/tools"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "calculator",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Random Pokemon Generator UI",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:fusion-generator", "tool:team-planner", "tool:type-weakness"],
    },
    {
      id: "core:games",
      route: "/games",
      canonicalUrl: canonicalUrl("/games"),
      template: "directory",
      sitemapFamily: "core",
      primaryIntent: "entertainment",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Random Pokemon Generator UI",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["game:whos-that-pokemon", "game:pokemon-wordle", "game:smash-or-pass"],
    },
    // Trust & Documentation Pages
    {
      id: "trust:how-it-works",
      route: "/how-it-works",
      canonicalUrl: canonicalUrl("/how-it-works"),
      template: "trust_doc",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Random Pokemon Generator Documentation",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["tool:fusion-generator", "trust:credits", "trust:about"],
    },
    {
      id: "trust:credits",
      route: "/credits",
      canonicalUrl: canonicalUrl("/credits"),
      template: "trust_doc",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Attribution & Rights Notice",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["trust:how-it-works", "trust:contact", "trust:about"],
    },
    {
      id: "trust:contact",
      route: "/contact",
      canonicalUrl: canonicalUrl("/contact"),
      template: "trust_doc",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Site Operator Contact",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["trust:about", "trust:credits"],
    },
    {
      id: "trust:about",
      route: "/about",
      canonicalUrl: canonicalUrl("/about"),
      template: "trust_doc",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Site Operator",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["trust:how-it-works", "trust:credits", "trust:contact"],
    },
    {
      id: "trust:privacy",
      route: "/privacy-policy",
      canonicalUrl: canonicalUrl("/privacy-policy"),
      template: "trust_doc",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Legal",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-03-20",
      publicationStatus: "INDEXABLE",
      relatedIds: ["trust:terms", "trust:contact"],
    },
    {
      id: "trust:terms",
      route: "/terms-of-service",
      canonicalUrl: canonicalUrl("/terms-of-service"),
      template: "trust_doc",
      sitemapFamily: "core",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "static_graphic",
      artworkCredit: "Legal",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-03-20",
      publicationStatus: "INDEXABLE",
      relatedIds: ["trust:privacy", "trust:credits"],
    },
  ];

  // Tools & Games
  const toolsAndGames: Array<[string, string, SeoRegistryEntry["primaryIntent"], string]> = [
    ["tool:fusion-generator", "/tools/fusion-generator", "generator", "2026-12-16"],
    ["tool:team-planner", "/tools/team-planner", "calculator", "2026-12-15"],
    ["tool:compare", "/tools/compare", "comparison", "2026-12-15"],
    ["tool:iv-calculator", "/tools/iv-calculator", "calculator", "2026-12-15"],
    ["tool:catch-rate", "/tools/catch-rate", "calculator", "2026-12-15"],
    ["tool:shiny-odds", "/tools/shiny-odds", "calculator", "2026-12-16"],
    ["tool:type-weakness", "/tools/type-weakness", "calculator", "2026-12-16"],
    ["tool:nickname-generator", "/tools/nickname-generator", "entertainment", "2026-12-15"],
    ["tool:favorite-picker", "/tools/favorite-picker", "entertainment", "2026-12-15"],
    ["game:whos-that-pokemon", "/games/whos-that-pokemon", "entertainment", "2026-12-16"],
    ["game:pokemon-wordle", "/games/pokemon-wordle", "entertainment", "2026-12-15"],
    ["game:smash-or-pass", "/games/smash-or-pass", "entertainment", "2026-12-15"],
  ];

  for (const [id, route, primaryIntent, lastModified] of toolsAndGames) {
    entries.push({
      id,
      route,
      canonicalUrl: canonicalUrl(route),
      template: id.startsWith("game:") ? "game" : "tool",
      sitemapFamily: "tools-games",
      primaryIntent,
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "interactive_canvas",
      artworkCredit: "PokéAPI / Client Tool",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified,
      publicationStatus: "INDEXABLE",
      relatedIds: ["core:tools", "tool:fusion-generator"],
    });
  }

  // Type Hubs
  for (const t of TYPE_META) {
    entries.push({
      id: `type:${t.id}`,
      route: `/types/${t.id}`,
      canonicalUrl: canonicalUrl(`/types/${t.id}`),
      template: "type_hub",
      sitemapFamily: "hubs",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: null,
      headId: null,
      bodyId: null,
      lastModified: "2026-12-15",
      publicationStatus: "INDEXABLE",
      relatedIds: ["core:types", "tool:type-weakness"],
    });
  }

  // Generation Hubs
  for (const g of GENERATION_META) {
    entries.push({
      id: `gen:${g.slug}`,
      route: `/generations/${g.slug}`,
      canonicalUrl: canonicalUrl(`/generations/${g.slug}`),
      template: "generation_hub",
      sitemapFamily: "hubs",
      primaryIntent: "informational",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(g.starterIds[0]),
      headId: null,
      bodyId: null,
      lastModified: "2026-12-15",
      publicationStatus: "INDEXABLE",
      relatedIds: ["core:generations", "core:pokemon"],
    });
  }

  // Pilot Parent Hubs
  for (const parent of getPilotParentEntries()) {
    entries.push({
      id: `parent:${parent.slug}`,
      route: parent.route,
      canonicalUrl: canonicalUrl(parent.route),
      template: "parent_fusion_hub",
      sitemapFamily: "hubs",
      primaryIntent: "combination",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: "official_artwork",
      artworkCredit: "PokéAPI Official Artwork",
      imageUrl: getOfficialArtworkUrl(parent.species.id),
      headId: parent.species.id,
      bodyId: null,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: ["core:pokemon", "tool:fusion-generator"],
    });
  }

  // Pilot Directional Fusion Pages
  for (const pair of PILOT_FUSION_PAIRS) {
    const isIfCustom = hasOfficialIfFusion(pair.head, pair.body);
    const imgUrl =
      isIfCustom && pair.head.ifId && pair.body.ifId
        ? getCustomFusionSpriteUrl(pair.head.ifId, pair.body.ifId)
        : getOfficialArtworkUrl(pair.head.id);

    entries.push({
      id: `fusion:${pair.headSlug}:${pair.bodySlug}`,
      route: pair.route,
      canonicalUrl: canonicalUrl(pair.route),
      template: "fusion_detail",
      sitemapFamily: "fusions",
      primaryIntent: "combination",
      datasetVersion: DATASET_VERSION,
      calculationVersion: CALCULATION_VERSION,
      contentStatus: "verified",
      artworkStatus: isIfCustom ? "if_custom_sprite" : "official_artwork",
      artworkCredit: isIfCustom
        ? "Infinite Fusion Community Sprite Vault (custom pixel art)"
        : "PokéAPI Official Artwork (paired with real-time Canvas Fusion)",
      imageUrl: imgUrl,
      headId: pair.head.id,
      bodyId: pair.body.id,
      lastModified: "2026-12-16",
      publicationStatus: "INDEXABLE",
      relatedIds: [
        `parent:${pair.headSlug}`,
        `parent:${pair.bodySlug}`,
        `fusion:${pair.bodySlug}:${pair.headSlug}`,
      ],
    });
  }

  return entries;
}
