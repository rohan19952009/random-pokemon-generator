import {
  ALL_TYPES,
  FUSION_SPECIES,
  computeBattleRole,
  computeBst,
  computeDefensiveMatchups,
  computeFusedStats,
  computeFusedTypes,
  fuseSpeciesName,
  getSpeciesById,
  hasOfficialIfFusion,
  type FusionSpecies,
} from "./fusion-engine";

export interface GenerationMeta {
  gen: number;
  slug: string;
  region: string;
  label: string;
  era: string;
  games: string;
  dexRange: string;
  summary: string;
  starterIds: number[];
}

export const GENERATION_META: GenerationMeta[] = [
  {
    gen: 1,
    slug: "gen-1-kanto",
    region: "Kanto",
    label: "Generation 1 (Kanto)",
    era: "1996",
    games: "Red, Blue & Yellow",
    dexRange: "#0001–#0151",
    summary:
      "Generation 1 introduces the original 151 Kanto Pokémon from Bulbasaur (#0001) to Mew (#0151), forming the core roster of classic teams, Nuzlocke runs, and Infinite Fusion custom sprites.",
    starterIds: [1, 4, 7],
  },
  {
    gen: 2,
    slug: "gen-2-johto",
    region: "Johto",
    label: "Generation 2 (Johto)",
    era: "1999",
    games: "Gold, Silver & Crystal",
    dexRange: "#0152–#0251",
    summary:
      "Generation 2 adds 100 Johto Pokémon from Chikorita (#0152) to Celebi (#0251), introducing the Dark and Steel types, cross-gen evolutions, and iconic fusions like Tyranitar and Umbreon.",
    starterIds: [152, 155, 158],
  },
  {
    gen: 3,
    slug: "gen-3-hoenn",
    region: "Hoenn",
    label: "Generation 3 (Hoenn)",
    era: "2002",
    games: "Ruby, Sapphire & Emerald",
    dexRange: "#0252–#0386",
    summary:
      "Generation 3 spans 135 Hoenn Pokémon from Treecko (#0252) to Deoxys (#0386), expanding Abilities, Double Battles, and powerhouse pseudo-legendaries such as Salamence, Metagross, and Rayquaza.",
    starterIds: [252, 255, 258],
  },
  {
    gen: 4,
    slug: "gen-4-sinnoh",
    region: "Sinnoh",
    label: "Generation 4 (Sinnoh)",
    era: "2006",
    games: "Diamond, Pearl & Platinum",
    dexRange: "#0387–#0493",
    summary:
      "Generation 4 brings 107 Sinnoh Pokémon from Turtwig (#0387) to Arceus (#0493), introducing the Physical/Special split alongside fan-favorite fusion bases Lucario, Garchomp, Togekiss, and Giratina.",
    starterIds: [387, 390, 393],
  },
  {
    gen: 5,
    slug: "gen-5-unova",
    region: "Unova",
    label: "Generation 5 (Unova)",
    era: "2010",
    games: "Black, White, Black 2 & White 2",
    dexRange: "#0494–#0649",
    summary:
      "Generation 5 features the largest single-region influx with 156 Unova Pokémon from Victini (#0494) to Genesect (#0649), including Volcarona, Hydreigon, Haxorus, and Kyurem.",
    starterIds: [495, 498, 501],
  },
  {
    gen: 6,
    slug: "gen-6-kalos",
    region: "Kalos",
    label: "Generation 6 (Kalos)",
    era: "2013",
    games: "X & Y",
    dexRange: "#0650–#0721",
    summary:
      "Generation 6 introduces 72 Kalos Pokémon from Chespin (#0650) to Volcanion (#0721) and the Fairy type, anchored by Greninja, Aegislash, Sylveon, and Xerneas.",
    starterIds: [650, 653, 656],
  },
  {
    gen: 7,
    slug: "gen-7-alola",
    region: "Alola",
    label: "Generation 7 (Alola)",
    era: "2016",
    games: "Sun, Moon, Ultra Sun & Ultra Moon",
    dexRange: "#0722–#0809",
    summary:
      "Generation 7 introduces 88 Alolan Pokémon from Rowlet (#0722) to Melmetal (#0809), including Mimikyu, the Guardian Deities, Ultra Beasts, and Dusk Mane Necrozma.",
    starterIds: [722, 725, 728],
  },
  {
    gen: 8,
    slug: "gen-8-galar",
    region: "Galar & Hisui",
    label: "Generation 8 (Galar)",
    era: "2019",
    games: "Sword, Shield & Legends: Arceus",
    dexRange: "#0810–#0905",
    summary:
      "Generation 8 adds 96 Galar and Hisui Pokémon from Grookey (#0810) to Enamorus (#0905), highlighted by Dragapult, Zacian, Corviknight, Toxtricity, and Ursaluna.",
    starterIds: [810, 813, 816],
  },
  {
    gen: 9,
    slug: "gen-9-paldea",
    region: "Paldea & Kitakami",
    label: "Generation 9 (Paldea)",
    era: "2022",
    games: "Scarlet & Violet (+ The Hidden Treasure of Area Zero)",
    dexRange: "#0906–#1025",
    summary:
      "Generation 9 expands the Pokédex with 120 Paldea, Kitakami, and Blueberry Academy Pokémon from Sprigatito (#0906) to Pecharunt (#1025), including Paradox forms, Tinkaton, Koraidon, and Miraidon.",
    starterIds: [906, 909, 912],
  },
];

export interface TypeMeta {
  id: string;
  name: string;
  tagline: string;
  strategySummary: string;
  strongAgainst: string[];
  weakAgainst: string[];
  noEffectAgainst: string[];
}

const OFFENSIVE_CHART: Record<
  string,
  { strongAgainst: string[]; weakAgainst: string[]; noEffectAgainst: string[] }
> = {
  normal: { strongAgainst: [], weakAgainst: ["rock", "steel"], noEffectAgainst: ["ghost"] },
  fire: { strongAgainst: ["grass", "ice", "bug", "steel"], weakAgainst: ["fire", "water", "rock", "dragon"], noEffectAgainst: [] },
  water: { strongAgainst: ["fire", "ground", "rock"], weakAgainst: ["water", "grass", "dragon"], noEffectAgainst: [] },
  electric: { strongAgainst: ["water", "flying"], weakAgainst: ["electric", "grass", "dragon"], noEffectAgainst: ["ground"] },
  grass: { strongAgainst: ["water", "ground", "rock"], weakAgainst: ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"], noEffectAgainst: [] },
  ice: { strongAgainst: ["grass", "ground", "flying", "dragon"], weakAgainst: ["fire", "water", "ice", "steel"], noEffectAgainst: [] },
  fighting: { strongAgainst: ["normal", "ice", "rock", "dark", "steel"], weakAgainst: ["poison", "flying", "psychic", "bug", "fairy"], noEffectAgainst: ["ghost"] },
  poison: { strongAgainst: ["grass", "fairy"], weakAgainst: ["poison", "ground", "rock", "ghost"], noEffectAgainst: ["steel"] },
  ground: { strongAgainst: ["fire", "electric", "poison", "rock", "steel"], weakAgainst: ["grass", "bug"], noEffectAgainst: ["flying"] },
  flying: { strongAgainst: ["grass", "fighting", "bug"], weakAgainst: ["electric", "rock", "steel"], noEffectAgainst: [] },
  psychic: { strongAgainst: ["fighting", "poison"], weakAgainst: ["psychic", "steel"], noEffectAgainst: ["dark"] },
  bug: { strongAgainst: ["grass", "psychic", "dark"], weakAgainst: ["fire", "fighting", "poison", "flying", "ghost", "steel", "fairy"], noEffectAgainst: [] },
  rock: { strongAgainst: ["fire", "ice", "flying", "bug"], weakAgainst: ["fighting", "ground", "steel"], noEffectAgainst: [] },
  ghost: { strongAgainst: ["psychic", "ghost"], weakAgainst: ["dark"], noEffectAgainst: ["normal"] },
  dragon: { strongAgainst: ["dragon"], weakAgainst: ["steel"], noEffectAgainst: ["fairy"] },
  dark: { strongAgainst: ["psychic", "ghost"], weakAgainst: ["fighting", "dark", "fairy"], noEffectAgainst: [] },
  steel: { strongAgainst: ["ice", "rock", "fairy"], weakAgainst: ["fire", "water", "electric", "steel"], noEffectAgainst: [] },
  fairy: { strongAgainst: ["fighting", "dragon", "dark"], weakAgainst: ["fire", "poison", "steel"], noEffectAgainst: [] },
};

const TYPE_TAGLINES: Record<string, { tagline: string; summary: string }> = {
  normal: {
    tagline: "Single-weakness versatility & Ghost immunity",
    summary: "Normal-type Pokémon take 2× damage only from Fighting while ignoring Ghost completely, making Normal/Ghost one of the strongest defensive fusion typings in the game.",
  },
  fire: {
    tagline: "High-powered burn offense & Steel/Grass coverage",
    summary: "Fire-type Pokémon break Steel walls, pressure Grass and Ice cores, and shine in sun-boosted or mixed Special Attacking fusions.",
  },
  water: {
    tagline: "Balanced defensive core with few weaknesses",
    summary: "Water is the most reliable defensive and balanced core typing, pairing seamlessly with Ground, Steel, or Dragon for minimal weaknesses.",
  },
  electric: {
    tagline: "High-speed Volt Switch & single Ground weakness",
    summary: "Electric-type Pokémon bring blistering Speed tiers and only one weakness (Ground), which Levitate or Flying-type fusion partners neutralize entirely.",
  },
  grass: {
    tagline: "Status control, Leech Seed & Spore utility",
    summary: "Grass-type Pokémon excel at disrupting Water and Ground cores while adding powder immunities and healing utility to defensive fusions.",
  },
  ice: {
    tagline: "Premier Dragon & Ground offensive check",
    summary: "Ice provides lethal BoltBeam-style coverage against Dragon, Flying, and Ground threats, especially when fused onto faster Steel or Water bodies.",
  },
  fighting: {
    tagline: "Unmatched physical wallbreaking & Rock/Steel coverage",
    summary: "Fighting attacks smash five types for super-effective damage, including Steel, Rock, and Dark, making it a staple offensive secondary type.",
  },
  poison: {
    tagline: "Fairy counterplay & Toxic Spikes absorber",
    summary: "Poison-type Pokémon shut down dominant Fairy attackers, absorb Toxic Spikes on switch-in, and anchor bulky defensive cores.",
  },
  ground: {
    tagline: "Electric immunity & premier 5-type Earthquake STAB",
    summary: "Ground hits five types super effectively—including Steel and Electric—making Water/Ground and Dragon/Ground enduring staples.",
  },
  flying: {
    tagline: "Ground immunity & Tailwind tempo control",
    summary: "Flying grants full Ground immunity and pairs effortlessly with Fire, Electric, and Steel partners to eliminate Earthquake vulnerabilities.",
  },
  psychic: {
    tagline: "Special attack power & Trick Room / terrain setters",
    summary: "Psychic-type specialists feature some of the highest Special Attack stats across all 1,025 species, thriving in fast Special Sweeper fusions.",
  },
  bug: {
    tagline: "U-turn momentum & Sticky Web hazard support",
    summary: "Bug offers tactical pivot utility with U-turn and hazard control via Sticky Web, plus rare 4× resistances when paired with Steel.",
  },
  rock: {
    tagline: "Sandstorm Sp. Def boost & Stealth Rock pressure",
    summary: "Rock-type attackers crush Flying, Fire, and Ice threats and gain a +50% Special Defense boost under Sandstorm.",
  },
  ghost: {
    tagline: "Double Normal/Fighting immunities & spinblocking",
    summary: "Ghost provides rare immunities to Normal and Fighting and near-unresisted neutral STAB coverage across generations.",
  },
  dragon: {
    tagline: "Highest average BST & elemental quadruple resistances",
    summary: "Dragon is home to pseudo-legendaries and box legendaries across Gen 1–9, resisting Fire, Water, Grass, and Electric simultaneously.",
  },
  dark: {
    tagline: "Psychic immunity, Knock Off & Prankster immunity",
    summary: "Dark-type Pokémon bring Psychic immunity, immunity to opposing Prankster status moves, and punishing Knock Off disruption.",
  },
  steel: {
    tagline: "Poison immunity & 10 defensive resistances",
    summary: "Steel boasts the strongest defensive profile in Pokémon with 10 resistances and Poison immunity—turning fragile sweepers into fortress fusions.",
  },
  fairy: {
    tagline: "Dragon immunity & premier defensive/offensive balance",
    summary: "Fairy shuts down Dragon spam cleanly while hitting Fighting, Dark, and Dragon for 2× damage, pairing best with Steel, Fire, or Ground.",
  },
};

export const TYPE_META: TypeMeta[] = ALL_TYPES.map((type) => ({
  id: type,
  name: type.charAt(0).toUpperCase() + type.slice(1),
  tagline: TYPE_TAGLINES[type].tagline,
  strategySummary: TYPE_TAGLINES[type].summary,
  ...OFFENSIVE_CHART[type],
}));

export function getTypeMeta(typeId: string): TypeMeta | undefined {
  return TYPE_META.find((t) => t.id === typeId.toLowerCase());
}

export function getGenerationMetaBySlug(slug: string): GenerationMeta | undefined {
  return GENERATION_META.find((g) => g.slug === slug.toLowerCase());
}

export function getSpeciesByType(typeId: string) {
  const cleanType = typeId.toLowerCase();
  const list = FUSION_SPECIES.filter((s) => s.types.includes(cleanType)).sort(
    (a, b) => computeBst(b.stats) - computeBst(a.stats)
  );
  const avgBst =
    list.length > 0
      ? Math.round(list.reduce((sum, s) => sum + computeBst(s.stats), 0) / list.length)
      : 0;
  const legendaryCount = list.filter((s) => s.isLegendary || s.isMythical).length;
  const ifVaultCount = list.filter((s) => s.ifId !== null).length;

  // Pick 3 synergistic fusion partners across Generations 1-9
  const partnerCandidates = [6, 150, 248, 282, 384, 448, 658, 887, 888, 1008];
  const recommendedFusions = list.slice(0, 3).map((head, idx) => {
    const partnerId =
      partnerCandidates.find((pid) => pid !== head.id && (idx !== 1 || pid >= 658)) ??
      partnerCandidates[idx % partnerCandidates.length];
    const body = getSpeciesById(partnerId) ?? list[list.length - 1] ?? head;
    const stats = computeFusedStats(head, body);
    const types = computeFusedTypes(head.types, body.types);
    return {
      head,
      body,
      fusedName: fuseSpeciesName(head.name, body.name),
      fusedTypes: types,
      stats,
      role: computeBattleRole(stats),
      hasVault: hasOfficialIfFusion(head, body),
    };
  });

  return {
    list,
    count: list.length,
    avgBst,
    legendaryCount,
    ifVaultCount,
    top12: list.slice(0, 12),
    matchups: computeDefensiveMatchups([cleanType]),
    recommendedFusions,
  };
}

export function getSpeciesByGeneration(genNum: number) {
  const list = FUSION_SPECIES.filter((s) => s.gen === genNum).sort((a, b) => a.id - b.id);
  const byBst = [...list].sort((a, b) => computeBst(b.stats) - computeBst(a.stats));
  const avgBst =
    list.length > 0
      ? Math.round(list.reduce((sum, s) => sum + computeBst(s.stats), 0) / list.length)
      : 0;
  const legendaries = list.filter((s) => s.isLegendary || s.isMythical);
  const ifVaultCount = list.filter((s) => s.ifId !== null).length;

  const typeCounts = ALL_TYPES.map((type) => ({
    type,
    count: list.filter((s) => s.types.includes(type)).length,
  }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  return {
    list,
    count: list.length,
    avgBst,
    legendaries,
    ifVaultCount,
    top12: byBst.slice(0, 12),
    typeCounts,
  };
}

export interface CuratedFusionShowcaseItem {
  category: "Competitive S+ Tier" | "Iconic Classics" | "Gen 9 Paldea & Paradox" | "Zero-Weakness & Type Synergy";
  head: FusionSpecies;
  body: FusionSpecies;
  fusedName: string;
  fusedTypes: string[];
  bst: number;
  tier: string;
  role: string;
  hasVault: boolean;
  quadWeak: string[];
  weakCount: number;
  immune: string[];
  note: string;
}

const RAW_SHOWCASE_DEFS: Array<{
  category: CuratedFusionShowcaseItem["category"];
  headId: number;
  bodyId: number;
  note: string;
}> = [
  { category: "Competitive S+ Tier", headId: 150, bodyId: 448, note: "Blistering Psychic/Steel special-mixed threat with Elite tier stats." },
  { category: "Competitive S+ Tier", headId: 384, bodyId: 888, note: "Dragon/Fairy offensive synergy backed by box-legendary BST." },
  { category: "Competitive S+ Tier", headId: 445, bodyId: 212, note: "Dragon/Steel typing reduces weaknesses while boosting physical power." },
  { category: "Competitive S+ Tier", headId: 635, bodyId: 483, note: "Dark/Dragon special wallbreaker with bulky Steel-era stats." },
  { category: "Competitive S+ Tier", headId: 382, bodyId: 484, note: "Water/Dragon Drizzle core with single Fairy/Dragon weakness." },
  { category: "Competitive S+ Tier", headId: 248, bodyId: 530, note: "Sand-core powerhouse blending bulk with rapid physical sweeps." },

  { category: "Iconic Classics", headId: 25, bodyId: 6, note: "Classic mascot fusion pairing Electric offense with Flying Speed." },
  { category: "Iconic Classics", headId: 94, bodyId: 282, note: "Beloved Ghost/Fairy Infinite Fusion sprite & special sweeper." },
  { category: "Iconic Classics", headId: 149, bodyId: 248, note: "Gen 1 × Gen 2 pseudo-legendary powerhouse." },
  { category: "Iconic Classics", headId: 197, bodyId: 384, note: "Iconic Dark/Flying custom community sprite icon." },
  { category: "Iconic Classics", headId: 1, bodyId: 7, note: "Original Kanto starter fusion with Grass/Water balance." },
  { category: "Iconic Classics", headId: 130, bodyId: 466, note: "Water/Electric Intimidate physical breaker." },

  { category: "Gen 9 Paldea & Paradox", headId: 6, bodyId: 1008, note: "Fire/Dragon fusion powered by Miraidon's blistering Gen 9 Speed." },
  { category: "Gen 9 Paldea & Paradox", headId: 197, bodyId: 1007, note: "Dark/Dragon hybrid mixing Umbreon defenses with Koraidon power." },
  { category: "Gen 9 Paldea & Paradox", headId: 658, bodyId: 887, note: "Water/Ghost hyperspeed ninja-dragon hybrid." },
  { category: "Gen 9 Paldea & Paradox", headId: 959, bodyId: 987, note: "Fairy/Ghost Gen 9 fan-favorite combining Tinkaton & Flutter Mane." },
  { category: "Gen 9 Paldea & Paradox", headId: 937, bodyId: 6, note: "Ceruledge × Charizard Fire/Flying blade attacker." },
  { category: "Gen 9 Paldea & Paradox", headId: 1005, bodyId: 1006, note: "Paradox Dragon × Fighting/Fairy hybrid showcase." },

  { category: "Zero-Weakness & Type Synergy", headId: 292, bodyId: 302, note: "Wonder Guard–style Dark/Ghost minimalism with only Fairy weakness." },
  { category: "Zero-Weakness & Type Synergy", headId: 260, bodyId: 823, note: "Water/Steel defense backed by Swampert HP and Corviknight armor." },
  { category: "Zero-Weakness & Type Synergy", headId: 479, bodyId: 395, note: "Electric/Steel wall with classic Levitate synergy." },
  { category: "Zero-Weakness & Type Synergy", headId: 143, bodyId: 94, note: "Normal/Ghost fusion granting 3 immunities and 1 weakness." },
  { category: "Zero-Weakness & Type Synergy", headId: 212, bodyId: 462, note: "Bug/Steel chassis resisting 8 types + Poison immunity." },
  { category: "Zero-Weakness & Type Synergy", headId: 442, bodyId: 205, note: "Ghost/Steel defensive fortress." },
];

export const CURATED_FUSION_SHOWCASE: CuratedFusionShowcaseItem[] = RAW_SHOWCASE_DEFS.map(
  (def) => {
    const head = getSpeciesById(def.headId) ?? FUSION_SPECIES[0];
    const body = getSpeciesById(def.bodyId) ?? FUSION_SPECIES[5];
    const stats = computeFusedStats(head, body);
    const fusedTypes = computeFusedTypes(head.types, body.types);
    const matchups = computeDefensiveMatchups(fusedTypes);
    return {
      category: def.category,
      head,
      body,
      fusedName: fuseSpeciesName(head.name, body.name),
      fusedTypes,
      bst: stats.bst,
      tier: stats.tier,
      role: computeBattleRole(stats),
      hasVault: hasOfficialIfFusion(head, body),
      quadWeak: matchups.quadWeak,
      weakCount: matchups.weak.length + matchups.quadWeak.length,
      immune: matchups.immune,
      note: def.note,
    };
  }
);
