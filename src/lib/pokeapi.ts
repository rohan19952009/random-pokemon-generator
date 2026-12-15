import { LEGENDARY_IDS, MYTHICAL_IDS } from "./pokemon-data";

export interface TypeRelation {
  doubleDamageFrom: string[];
  halfDamageFrom: string[];
  noDamageFrom: string[];
}

export interface Pokemon {
  id: number;
  name: string;
  types: string[];
  imageUrl: string;
  height: number;
  weight: number;
  isLegendary: boolean;
  isMythical: boolean;
  stats: {
    hp: number;
    attack: number;
    defense: number;
    specialAttack: number;
    specialDefense: number;
    speed: number;
  };
  abilities: string[];
  flavorText: string;
  relations: TypeRelation;
}

export type PokemonCount = number | "all";

interface PokeApiTypeEntry {
  type: { name: string };
}

interface PokeApiStatEntry {
  base_stat: number;
}

interface PokeApiAbilityEntry {
  ability: { name: string };
}

interface PokeApiPokemonResponse {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: PokeApiTypeEntry[];
  stats: PokeApiStatEntry[];
  abilities: PokeApiAbilityEntry[];
}

interface PokeApiSpeciesResponse {
  is_legendary: boolean;
  is_mythical: boolean;
  flavor_text_entries: Array<{
    language: { name: string };
    flavor_text: string;
  }>;
}

interface PokeApiTypeResponse {
  damage_relations: {
    double_damage_from: Array<{ name: string }>;
    half_damage_from: Array<{ name: string }>;
    no_damage_from: Array<{ name: string }>;
  };
  pokemon: Array<{
    pokemon: { url: string };
  }>;
}

interface LitePokemonRecord {
  id: number;
  name: string;
  types: string[];
  stats: Pokemon["stats"];
  isLegendary: boolean;
  isMythical: boolean;
}

const POKEAPI_BASE = "https://pokeapi.co/api/v2";
const POKEMON_CACHE = new Map<string, Pokemon>();

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function getPokemonById(idOrName: string | number): Promise<Pokemon> {
  const cacheKey = String(idOrName).toLowerCase().trim();
  const cached = POKEMON_CACHE.get(cacheKey);
  if (cached) return cached;

  const [res, speciesRes] = await Promise.all([
    fetch(`${POKEAPI_BASE}/pokemon/${cacheKey}`),
    fetch(`${POKEAPI_BASE}/pokemon-species/${cacheKey}`),
  ]);

  if (!res.ok) throw new Error(`Pokemon ${idOrName} not found`);
  const data = (await res.json()) as PokeApiPokemonResponse;
  const speciesData: PokeApiSpeciesResponse = speciesRes.ok
    ? ((await speciesRes.json()) as PokeApiSpeciesResponse)
    : {
        is_legendary: false,
        is_mythical: false,
        flavor_text_entries: [],
      };

  const flavorText =
    speciesData.flavor_text_entries
      .find((entry) => entry.language.name === "en")
      ?.flavor_text.replace(/\f/g, " ") ||
    "This Pokémon remains a mystery in the records.";

  const typeResults = await Promise.all(
    data.types.map(async (t) => {
      const typeRes = await fetch(`${POKEAPI_BASE}/type/${t.type.name}`);
      if (!typeRes.ok) {
        return {
          damage_relations: {
            double_damage_from: [],
            half_damage_from: [],
            no_damage_from: [],
          },
          pokemon: [],
        } satisfies PokeApiTypeResponse;
      }
      return (await typeRes.json()) as PokeApiTypeResponse;
    })
  );

  const doubleDamageFrom = new Set<string>();
  const halfDamageFrom = new Set<string>();
  const noDamageFrom = new Set<string>();

  typeResults.forEach((typeData) => {
    typeData.damage_relations.double_damage_from.forEach((t) => doubleDamageFrom.add(t.name));
    typeData.damage_relations.half_damage_from.forEach((t) => halfDamageFrom.add(t.name));
    typeData.damage_relations.no_damage_from.forEach((t) => noDamageFrom.add(t.name));
  });

  const finalWeak = Array.from(doubleDamageFrom).filter(
    (t) => !halfDamageFrom.has(t) && !noDamageFrom.has(t)
  );
  const finalResist = Array.from(halfDamageFrom).filter(
    (t) => !doubleDamageFrom.has(t) && !noDamageFrom.has(t)
  );
  const finalImmune = Array.from(noDamageFrom);

  const formattedId = String(data.id).padStart(3, "0");
  const imageUrl = `https://assets.pokemon.com/assets/cms2/img/pokedex/full/${formattedId}.png`;

  const pokemon: Pokemon = {
    id: data.id,
    name: data.name,
    types: data.types.map((t) => t.type.name),
    imageUrl,
    height: data.height,
    weight: data.weight,
    isLegendary: speciesData.is_legendary || LEGENDARY_IDS.has(data.id),
    isMythical: speciesData.is_mythical || MYTHICAL_IDS.has(data.id),
    stats: {
      hp: data.stats[0].base_stat,
      attack: data.stats[1].base_stat,
      defense: data.stats[2].base_stat,
      specialAttack: data.stats[3].base_stat,
      specialDefense: data.stats[4].base_stat,
      speed: data.stats[5].base_stat,
    },
    abilities: data.abilities.map((a) => a.ability.name),
    flavorText,
    relations: {
      doubleDamageFrom: finalWeak,
      halfDamageFrom: finalResist,
      noDamageFrom: finalImmune,
    },
  };

  POKEMON_CACHE.set(String(data.id), pokemon);
  POKEMON_CACHE.set(data.name.toLowerCase(), pokemon);
  return pokemon;
}

// DEPRECATED: Combined into getPokemonById for Zero-Latency performance.
export async function getEnhancedPokemonData(pokemon: Pokemon): Promise<Pokemon> {
  return pokemon;
}

let BUNDLED_MAP_LITE: Map<number, LitePokemonRecord> | null = null;
let BUNDLED_POKEMON_LITE: LitePokemonRecord[] = [];
let BUNDLED_MAP_FULL: Map<number, Pokemon> | null = null;

async function ensureLiteBundleLoaded() {
  if (BUNDLED_MAP_LITE) return;
  const BUNDLE = (await import("./pokedex-bundle-lite.json")).default as LitePokemonRecord[];
  BUNDLED_POKEMON_LITE = BUNDLE;
  BUNDLED_MAP_LITE = new Map(BUNDLED_POKEMON_LITE.map((p) => [p.id, p]));
}

export async function getFullPokemonDetails(id: number): Promise<Pokemon> {
  if (!BUNDLED_MAP_FULL) {
    const FULL_BUNDLE = (await import("./pokedex-bundle.json")).default as Pokemon[];
    BUNDLED_MAP_FULL = new Map(FULL_BUNDLE.map((p) => [p.id, p]));
  }

  const fromFull = BUNDLED_MAP_FULL.get(id);
  if (fromFull) return fromFull;

  return getPokemonById(id);
}

export async function getRandomPokemon(
  count: PokemonCount = 1,
  filters: {
    region?: string;
    type?: string;
    isLegendary?: boolean;
    isMythical?: boolean;
  }
): Promise<Pokemon[]> {
  await ensureLiteBundleLoaded();
  const regions: Record<string, { start: number; end: number; gen: number }> = {
    all: { start: 1, end: 1025, gen: 0 },
    kanto: { start: 1, end: 151, gen: 1 },
    johto: { start: 152, end: 251, gen: 2 },
    hoenn: { start: 252, end: 386, gen: 3 },
    sinnoh: { start: 387, end: 493, gen: 4 },
    unova: { start: 494, end: 649, gen: 5 },
    kalos: { start: 650, end: 721, gen: 6 },
    alola: { start: 722, end: 809, gen: 7 },
    galar: { start: 810, end: 905, gen: 8 },
    paldea: { start: 906, end: 1025, gen: 9 },
  };

  const range = regions[filters.region || "all"] || regions.all;
  let poolIds: number[] = [];

  const isRequestBundled =
    Boolean(filters.region) && ["kanto", "johto", "hoenn", "sinnoh"].includes(filters.region!);

  if (filters.type && filters.type !== "all") {
    if (isRequestBundled) {
      poolIds = BUNDLED_POKEMON_LITE.filter(
        (p) =>
          p.id >= range.start &&
          p.id <= range.end &&
          p.types.includes(filters.type!.toLowerCase())
      ).map((p) => p.id);
    } else {
      const res = await fetch(`${POKEAPI_BASE}/type/${filters.type.toLowerCase()}`);
      if (res.ok) {
        const data = (await res.json()) as PokeApiTypeResponse;
        poolIds = data.pokemon
          .map((p) => parseInt(p.pokemon.url.split("/").slice(-2, -1)[0], 10))
          .filter((id) => id >= range.start && id <= range.end);
      }
    }
  } else {
    for (let i = range.start; i <= range.end; i++) poolIds.push(i);
  }

  if (filters.isLegendary || filters.isMythical) {
    poolIds = poolIds.filter((id) => {
      if (filters.isLegendary && LEGENDARY_IDS.has(id)) return true;
      if (filters.isMythical && MYTHICAL_IDS.has(id)) return true;
      return false;
    });
  }

  if (poolIds.length === 0) return [];

  const finalCount =
    count === "all" ? Math.min(poolIds.length, 2000) : Math.min(count, poolIds.length);
  const selectedIds = shuffleArray(poolIds).slice(0, finalCount);

  const results: Pokemon[] = [];
  const queue: number[] = [];

  selectedIds.forEach((id) => {
    const liteData = BUNDLED_MAP_LITE!.get(id);
    if (liteData) {
      results.push({
        ...liteData,
        imageUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png`,
        height: 0,
        weight: 0,
        abilities: [],
        flavorText: "",
        relations: { doubleDamageFrom: [], halfDamageFrom: [], noDamageFrom: [] },
      });
    } else {
      queue.push(id);
    }
  });

  if (queue.length > 0) {
    const concurrencyLevel = 10;
    const workers = Array.from({ length: Math.min(concurrencyLevel, queue.length) }).map(
      async () => {
        while (queue.length > 0) {
          const id = queue.shift();
          if (!id) break;
          try {
            const p = await getPokemonById(id);
            results.push(p);
          } catch (e) {
            console.error(`Failed to fetch ${id}:`, e);
          }
        }
      }
    );
    await Promise.all(workers);
  }

  const orderMap = new Map(selectedIds.map((id, index) => [id, index]));
  return results.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
}

export const POKEMON_TYPES = [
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
];

export const REGIONS = [
  "all",
  "kanto",
  "johto",
  "hoenn",
  "sinnoh",
  "unova",
  "kalos",
  "alola",
  "galar",
  "paldea",
];
