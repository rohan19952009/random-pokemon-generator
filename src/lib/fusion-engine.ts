import rawSpecies from "./fusion-species.json";

export interface FusionSpeciesStats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface FusionSpecies {
  id: number; // National Dex 1..1025
  ifId: number | null; // Infinite Fusion Dex 1..501 when available
  gen: number; // 1..9
  isLegendary: boolean;
  isMythical: boolean;
  name: string;
  types: string[];
  abilities: string[];
  hiddenAbilities: string[];
  stats: FusionSpeciesStats;
  shape?: string;
  hb?: [number, number, number, number]; // [hx, hy, hw, hh] permille (0..1000) full unclipped cranial bounds
  nk?: [number, number, number]; // [nx, ny, scalePermille] body neck socket & scale
  ca?: [number, number, number]; // [cxRatio, cyRatio, jawSpanPermille] chin attachment inside hb (0..1000)
  dir?: -1 | 0 | 1; // -1 facing left, 0 centered/front, 1 facing right
  tc?: [number, number, number]; // [r, g, b] torso collar fill
}

export interface AnatomyAdjustments {
  hx: number; // -24..24 px offset
  hy: number; // -24..24 px offset
  hs: number; // 70..140 % head scale
  flipHead: boolean;
  invertPalette: boolean;
}

export interface FusedStatsResult extends FusionSpeciesStats {
  bst: number;
  headBst: number;
  bodyBst: number;
  deltaFromAverage: number;
  tier: "S+" | "S" | "A" | "B" | "C";
}

export interface DefensiveMatchups {
  quadWeak: string[];
  weak: string[];
  neutral: string[];
  resist: string[];
  quadResist: string[];
  immune: string[];
}

export interface FusionPreset {
  label: string;
  headId: number;
  bodyId: number;
}

export type ShinyMode = "none" | "head" | "body" | "both";
export type SpriteVariant = "" | "a" | "b" | "c";

export const SPRITE_VAULT_BASE = "https://sprites.pokemon-fusion-generator.org";
export const OFFICIAL_ARTWORK_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";
export const OFFICIAL_PIXEL_SPRITE_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

export const FUSION_SPECIES: FusionSpecies[] = rawSpecies as FusionSpecies[];

const SPECIES_BY_ID = new Map<number, FusionSpecies>(
  FUSION_SPECIES.map((species) => [species.id, species])
);

const SPECIES_BY_SLUG = new Map<string, FusionSpecies>(
  FUSION_SPECIES.map((species) => [normalizeSpeciesKey(species.name), species])
);

function normalizeSpeciesKey(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/♀/g, "f")
    .replace(/♂/g, "m")
    .replace(/[^a-z0-9]/g, "");
}

export function getSpeciesById(id: number): FusionSpecies | undefined {
  return SPECIES_BY_ID.get(id);
}

export function findSpeciesByName(name: string): FusionSpecies | undefined {
  return SPECIES_BY_SLUG.get(normalizeSpeciesKey(name));
}

export function getOfficialArtworkUrl(nationalId: number): string {
  return `${OFFICIAL_ARTWORK_BASE}/${nationalId}.png`;
}

export function getPixelSpriteUrl(nationalId: number): string {
  return `${OFFICIAL_PIXEL_SPRITE_BASE}/${nationalId}.png`;
}

export function getFallbackPixelSpriteUrl(nationalId: number): string {
  return getPixelSpriteUrl(nationalId);
}

export function getBaseSpriteUrl(nationalId: number): string {
  return getOfficialArtworkUrl(nationalId);
}

export function hasOfficialIfFusion(head: FusionSpecies, body: FusionSpecies): boolean {
  return head.ifId !== null && body.ifId !== null;
}

export function getCustomVariantUrl(
  headIfId: number,
  bodyIfId: number,
  suffix: SpriteVariant = ""
): string {
  return `${SPRITE_VAULT_BASE}/custom/${headIfId}.${bodyIfId}${suffix}.png`;
}

export function getCustomFusionSpriteUrl(headIfId: number, bodyIfId: number): string {
  return getCustomVariantUrl(headIfId, bodyIfId, "");
}

export function getAutogenFusionSpriteUrl(headIfId: number, bodyIfId: number): string {
  return `${SPRITE_VAULT_BASE}/autogen/${headIfId}/${headIfId}.${bodyIfId}.png`;
}

export function computeShinyHueShift(
  headId: number,
  bodyId: number,
  mode: ShinyMode
): number {
  if (mode === "none") return 0;
  const seed = (headId * 41 + bodyId * 17) % 280;
  if (mode === "head") return seed + 40;
  if (mode === "body") return ((seed + 140) % 280) + 40;
  return ((seed + 215) % 280) + 40;
}

export function fuseSpeciesName(headName: string, bodyName: string): string {
  const cleanHead = headName.replace(/[^a-zA-Z]/g, "");
  const cleanBody = bodyName.replace(/[^a-zA-Z]/g, "");
  if (!cleanHead || !cleanBody) return "Hybrid";

  const splitHead = Math.max(2, Math.ceil(cleanHead.length / 2));
  const splitBody = Math.max(0, Math.min(cleanBody.length - 2, Math.floor(cleanBody.length / 2)));

  const prefix = cleanHead.slice(0, splitHead);
  const suffix = cleanBody.slice(splitBody);
  let merged = (prefix + suffix).slice(0, 14);

  // Prevent name collision when shared suffixes/prefixes (e.g. Koraidon + Miraidon) yield a parent's exact name
  const lowerHead = cleanHead.toLowerCase();
  const lowerBody = cleanBody.toLowerCase();
  if (
    lowerHead !== lowerBody &&
    (merged.toLowerCase() === lowerHead || merged.toLowerCase() === lowerBody)
  ) {
    const bodyLead = cleanBody.slice(0, Math.max(3, Math.ceil(cleanBody.length / 2)));
    merged = (prefix + bodyLead).slice(0, 14);
    if (merged.toLowerCase() === lowerHead || merged.toLowerCase() === lowerBody) {
      merged = (cleanHead.slice(0, Math.max(3, splitHead - 1)) + bodyLead).slice(0, 14);
    }
  }

  return merged.charAt(0).toUpperCase() + merged.slice(1).toLowerCase();
}

export function fuseTripleName(
  headName: string,
  bodyName: string,
  coreName: string
): string {
  const h = headName.replace(/[^a-zA-Z]/g, "");
  const m = coreName.replace(/[^a-zA-Z]/g, "");
  const b = bodyName.replace(/[^a-zA-Z]/g, "");
  if (!h || !m || !b) return "Trihybrid";

  const p1 = h.slice(0, Math.min(4, Math.max(2, Math.ceil(h.length * 0.4))));
  const p2Start = Math.max(1, Math.floor(m.length * 0.25));
  const p2 = m.slice(p2Start, p2Start + Math.min(4, Math.max(2, Math.ceil(m.length * 0.35))));
  const p3 = b.slice(Math.max(0, b.length - Math.min(4, Math.max(3, Math.ceil(b.length * 0.45)))));

  const merged = (p1 + p2 + p3).slice(0, 15);
  return merged.charAt(0).toUpperCase() + merged.slice(1).toLowerCase();
}

/**
 * Official Infinite Fusion typing rule:
 * Primary type comes from Head's primary type; secondary comes from Body's
 * secondary type (or primary if monotype), deduplicated if identical.
 */
export function computeFusedTypes(headTypes: string[], bodyTypes: string[]): string[] {
  const primary = headTypes[0] || "normal";
  const bodyPick = bodyTypes[1] || bodyTypes[0] || "normal";
  const secondary = bodyPick === primary && bodyTypes[0] !== primary ? bodyTypes[0] : bodyPick;
  return secondary && secondary !== primary ? [primary, secondary] : [primary];
}

export function computeTripleTypes(
  headTypes: string[],
  bodyTypes: string[],
  coreTypes: string[]
): string[] {
  const primary = headTypes[0] || "normal";
  const candidates = [
    bodyTypes[1],
    bodyTypes[0],
    coreTypes[0],
    coreTypes[1],
    headTypes[1],
  ].filter((t): t is string => Boolean(t));
  const secondary = candidates.find((t) => t !== primary);
  return secondary ? [primary, secondary] : [primary];
}

export function computeBst(stats: FusionSpeciesStats): number {
  return stats.hp + stats.atk + stats.def + stats.spa + stats.spd + stats.spe;
}

/**
 * Official Infinite Fusion weighted stat formulas:
 * - Head governs HP, Sp. Atk, Sp. Def (2/3 Head + 1/3 Body)
 * - Body governs Attack, Defense, Speed (2/3 Body + 1/3 Head)
 */
export function computeFusedStats(
  head: FusionSpecies,
  body: FusionSpecies
): FusedStatsResult {
  const hp = Math.floor((2 * head.stats.hp + body.stats.hp) / 3);
  const spa = Math.floor((2 * head.stats.spa + body.stats.spa) / 3);
  const spd = Math.floor((2 * head.stats.spd + body.stats.spd) / 3);
  const atk = Math.floor((2 * body.stats.atk + head.stats.atk) / 3);
  const def = Math.floor((2 * body.stats.def + head.stats.def) / 3);
  const spe = Math.floor((2 * body.stats.spe + head.stats.spe) / 3);

  const bst = hp + atk + def + spa + spd + spe;
  const headBst = computeBst(head.stats);
  const bodyBst = computeBst(body.stats);
  const avgBst = Math.round((headBst + bodyBst) / 2);
  const deltaFromAverage = bst - avgBst;

  const tier: FusedStatsResult["tier"] =
    bst >= 620 ? "S+" : bst >= 540 ? "S" : bst >= 470 ? "A" : bst >= 390 ? "B" : "C";

  return { hp, atk, def, spa, spd, spe, bst, headBst, bodyBst, deltaFromAverage, tier };
}

export function computeTripleStats(
  head: FusionSpecies,
  body: FusionSpecies,
  core: FusionSpecies
): FusedStatsResult {
  const clampStat = (v: number) => Math.min(255, Math.floor(v * 1.04));
  const hp = clampStat(0.5 * head.stats.hp + 0.25 * body.stats.hp + 0.25 * core.stats.hp);
  const spa = clampStat(0.5 * head.stats.spa + 0.25 * body.stats.spa + 0.25 * core.stats.spa);
  const spd = clampStat(0.5 * head.stats.spd + 0.25 * body.stats.spd + 0.25 * core.stats.spd);
  const atk = clampStat(0.5 * body.stats.atk + 0.25 * head.stats.atk + 0.25 * core.stats.atk);
  const def = clampStat(0.5 * body.stats.def + 0.25 * head.stats.def + 0.25 * core.stats.def);
  const spe = clampStat(0.5 * body.stats.spe + 0.25 * head.stats.spe + 0.25 * core.stats.spe);

  const bst = hp + atk + def + spa + spd + spe;
  const headBst = computeBst(head.stats);
  const bodyBst = computeBst(body.stats);
  const coreBst = computeBst(core.stats);
  const avgBst = Math.round((headBst + bodyBst + coreBst) / 3);
  const deltaFromAverage = bst - avgBst;

  const tier: FusedStatsResult["tier"] =
    bst >= 620 ? "S+" : bst >= 540 ? "S" : bst >= 470 ? "A" : bst >= 390 ? "B" : "C";

  return { hp, atk, def, spa, spd, spe, bst, headBst, bodyBst, deltaFromAverage, tier };
}

export function computeBattleRole(stats: FusedStatsResult): string {
  const maxAtk = Math.max(stats.atk, stats.spa);
  const bulk = stats.hp + Math.round((stats.def + stats.spd) / 2);

  if (stats.spe >= 100 && maxAtk >= 105) {
    if (Math.abs(stats.atk - stats.spa) <= 15) return "Fast Mixed Sweeper";
    return stats.atk > stats.spa ? "Fast Physical Sweeper" : "Fast Special Sweeper";
  }
  if (bulk >= 200 && stats.def >= stats.spd + 18) return "Physical Wall";
  if (bulk >= 200 && stats.spd >= stats.def + 18) return "Special Wall";
  if (bulk >= 210 && maxAtk < 95) return "Defensive Tank";
  if (maxAtk >= 110 && stats.spe < 75) {
    return bulk >= 185 ? "Bulky Wallbreaker" : "Heavy Wallbreaker";
  }
  if (Math.abs(stats.atk - stats.spa) <= 14 && maxAtk >= 95) return "Mixed Attacker";
  if (stats.atk > stats.spa + 20) return "Physical Bruiser";
  if (stats.spa > stats.atk + 20) return "Special Striker";
  return "Balanced All-Rounder";
}

function formatAbilityName(raw: string): string {
  return raw
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function computeCombinedAbilities(
  head: FusionSpecies,
  body: FusionSpecies
): { standard: string[]; hidden: string[] } {
  const standard = Array.from(
    new Set([...head.abilities, ...body.abilities].map(formatAbilityName))
  );
  const hidden = Array.from(
    new Set(
      [...head.hiddenAbilities, ...body.hiddenAbilities]
        .map(formatAbilityName)
        .filter((a) => !standard.includes(a))
    )
  );
  return { standard, hidden };
}

export function computeTripleAbilities(
  head: FusionSpecies,
  body: FusionSpecies,
  core: FusionSpecies
): { standard: string[]; hidden: string[] } {
  const standard = Array.from(
    new Set([...head.abilities, ...body.abilities, ...core.abilities].map(formatAbilityName))
  );
  const hidden = Array.from(
    new Set(
      [...head.hiddenAbilities, ...body.hiddenAbilities, ...core.hiddenAbilities]
        .map(formatAbilityName)
        .filter((a) => !standard.includes(a))
    )
  );
  return { standard, hidden };
}

export const TYPE_COLORS: Record<string, string> = {
  normal: "#a8a77a",
  fire: "#ee8130",
  water: "#6390f0",
  electric: "#f7d02c",
  grass: "#7ac74c",
  ice: "#96d9d6",
  fighting: "#c22e28",
  poison: "#a33ea1",
  ground: "#e2bf65",
  flying: "#a98ff3",
  psychic: "#f95587",
  bug: "#a6b91a",
  rock: "#b6a136",
  ghost: "#735797",
  dragon: "#6f35fc",
  dark: "#705746",
  steel: "#b7b7ce",
  fairy: "#d685ad",
};

export const ALL_TYPES = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
] as const;

const DEFENSIVE_CHART: Record<string, Record<string, number>> = {
  normal: { fighting: 2, ghost: 0 },
  fire: { water: 2, ground: 2, rock: 2, fire: 0.5, grass: 0.5, ice: 0.5, bug: 0.5, steel: 0.5, fairy: 0.5 },
  water: { electric: 2, grass: 2, fire: 0.5, water: 0.5, ice: 0.5, steel: 0.5 },
  electric: { ground: 2, electric: 0.5, flying: 0.5, steel: 0.5 },
  grass: { fire: 2, ice: 2, poison: 2, flying: 2, bug: 2, water: 0.5, electric: 0.5, grass: 0.5, ground: 0.5 },
  ice: { fire: 2, fighting: 2, rock: 2, steel: 2, ice: 0.5 },
  fighting: { flying: 2, psychic: 2, fairy: 2, bug: 0.5, rock: 0.5, dark: 0.5 },
  poison: { ground: 2, psychic: 2, fighting: 0.5, poison: 0.5, grass: 0.5, bug: 0.5, fairy: 0.5 },
  ground: { water: 2, grass: 2, ice: 2, poison: 0.5, rock: 0.5, electric: 0 },
  flying: { electric: 2, ice: 2, rock: 2, grass: 0.5, fighting: 0.5, bug: 0.5, ground: 0 },
  psychic: { bug: 2, ghost: 2, dark: 2, fighting: 0.5, psychic: 0.5 },
  bug: { fire: 2, flying: 2, rock: 2, fighting: 0.5, grass: 0.5, ground: 0.5 },
  rock: { water: 2, grass: 2, fighting: 2, ground: 2, steel: 2, normal: 0.5, fire: 0.5, poison: 0.5, flying: 0.5 },
  ghost: { ghost: 2, dark: 2, poison: 0.5, bug: 0.5, normal: 0, fighting: 0 },
  dragon: { ice: 2, dragon: 2, fairy: 2, fire: 0.5, water: 0.5, electric: 0.5, grass: 0.5 },
  dark: { fighting: 2, bug: 2, fairy: 2, ghost: 0.5, dark: 0.5, psychic: 0 },
  steel: {
    fire: 2,
    fighting: 2,
    ground: 2,
    normal: 0.5,
    grass: 0.5,
    ice: 0.5,
    flying: 0.5,
    psychic: 0.5,
    bug: 0.5,
    rock: 0.5,
    dragon: 0.5,
    steel: 0.5,
    fairy: 0.5,
    poison: 0,
  },
  fairy: { poison: 2, steel: 2, fighting: 0.5, bug: 0.5, dark: 0.5, dragon: 0 },
};

export function computeDefensiveMatchups(types: string[]): DefensiveMatchups {
  const quadWeak: string[] = [];
  const weak: string[] = [];
  const neutral: string[] = [];
  const resist: string[] = [];
  const quadResist: string[] = [];
  const immune: string[] = [];

  for (const atkType of ALL_TYPES) {
    let multiplier = 1;
    for (const defType of types) {
      const chart = DEFENSIVE_CHART[defType];
      if (chart && chart[atkType] !== undefined) {
        multiplier *= chart[atkType];
      }
    }
    if (multiplier === 0) immune.push(atkType);
    else if (multiplier >= 4) quadWeak.push(atkType);
    else if (multiplier >= 2) weak.push(atkType);
    else if (multiplier <= 0.25) quadResist.push(atkType);
    else if (multiplier <= 0.5) resist.push(atkType);
    else neutral.push(atkType);
  }

  return { quadWeak, weak, neutral, resist, quadResist, immune };
}

export const ICONIC_PRESETS: FusionPreset[] = [
  { label: "Pikachu × Charizard", headId: 25, bodyId: 6 },
  { label: "Charizard × Miraidon", headId: 6, bodyId: 1008 },
  { label: "Gengar × Gardevoir", headId: 94, bodyId: 282 },
  { label: "Greninja × Dragapult", headId: 658, bodyId: 887 },
  { label: "Mewtwo × Lucario", headId: 150, bodyId: 448 },
  { label: "Rayquaza × Zacian", headId: 384, bodyId: 888 },
  { label: "Umbreon × Koraidon", headId: 197, bodyId: 1007 },
];
