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
  id: number;
  name: string;
  types: string[];
  abilities: string[];
  hiddenAbilities: string[];
  category: string;
  stats: FusionSpeciesStats;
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

export const SPRITE_VAULT_BASE = "https://sprites.pokemon-fusion-generator.org";

export const FUSION_SPECIES: FusionSpecies[] = rawSpecies as FusionSpecies[];

const SPECIES_BY_ID = new Map<number, FusionSpecies>(
  FUSION_SPECIES.map((species) => [species.id, species])
);

const SPECIES_BY_SLUG = new Map<string, FusionSpecies>(
  FUSION_SPECIES.map((species) => [normalizeSpeciesKey(species.name), species])
);

function normalizeSpeciesKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function getSpeciesById(id: number): FusionSpecies | undefined {
  return SPECIES_BY_ID.get(id);
}

export function findSpeciesByName(name: string): FusionSpecies | undefined {
  return SPECIES_BY_SLUG.get(normalizeSpeciesKey(name));
}

export function getBaseSpriteUrl(ifId: number): string {
  return `${SPRITE_VAULT_BASE}/base/${ifId}.png`;
}

export function getCustomFusionSpriteUrl(headId: number, bodyId: number): string {
  return `${SPRITE_VAULT_BASE}/custom/${headId}.${bodyId}.png`;
}

export function getAutogenFusionSpriteUrl(headId: number, bodyId: number): string {
  return `${SPRITE_VAULT_BASE}/autogen/${headId}/${headId}.${bodyId}.png`;
}

export function fuseSpeciesName(headName: string, bodyName: string): string {
  const cleanHead = headName.replace(/[^a-zA-Z]/g, "");
  const cleanBody = bodyName.replace(/[^a-zA-Z]/g, "");
  if (!cleanHead || !cleanBody) return "Hybrid";

  const splitHead = Math.max(2, Math.ceil(cleanHead.length / 2));
  const splitBody = Math.min(cleanBody.length - 2, Math.floor(cleanBody.length / 2));

  const prefix = cleanHead.slice(0, splitHead);
  const suffix = cleanBody.slice(Math.max(0, splitBody));
  const merged = (prefix + suffix).slice(0, 14);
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

export function computeCombinedAbilities(
  head: FusionSpecies,
  body: FusionSpecies
): { standard: string[]; hidden: string[] } {
  const formatAbility = (raw: string) =>
    raw
      .toLowerCase()
      .split(/[_\s-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");

  const standard = Array.from(
    new Set([...head.abilities, ...body.abilities].map(formatAbility))
  );
  const hidden = Array.from(
    new Set(
      [...head.hiddenAbilities, ...body.hiddenAbilities]
        .map(formatAbility)
        .filter((a) => !standard.includes(a))
    )
  );
  return { standard, hidden };
}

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
  { label: "Gengar × Gardevoir", headId: 94, bodyId: 287 },
  { label: "Mewtwo × Lucario", headId: 150, bodyId: 296 },
  { label: "Dragonite × Tyranitar", headId: 149, bodyId: 248 },
  { label: "Umbreon × Rayquaza", headId: 197, bodyId: 342 },
  { label: "Bulbasaur × Squirtle", headId: 1, bodyId: 7 },
];
