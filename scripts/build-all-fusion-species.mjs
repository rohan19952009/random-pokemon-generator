import fs from "node:fs";
import path from "node:path";

const IF_SOURCE_PATH =
  "C:\\Users\\hp\\.gemini\\antigravity\\scratch\\pokemon-fusion-generator\\.cache\\pif-meta\\speciesData.txt";
const OUT_PATH = path.resolve(process.cwd(), "src", "lib", "fusion-species.json");
const GRAPHQL_ENDPOINT = "https://graphql.pokeapi.co/v1beta2";

const GRAPHQL_QUERY = `{
  pokemon(where: {id: {_lte: 1025}}, order_by: {id: asc}) {
    id
    name
    pokemontypes(order_by: {slot: asc}) { type { name } }
    pokemonstats { base_stat stat { name } }
    pokemonabilities { is_hidden ability { name } }
    pokemonspecy { generation_id is_legendary is_mythical }
  }
}`;

const DISPLAY_NAME_OVERRIDES = {
  "nidoran-f": "Nidoran♀",
  "nidoran-m": "Nidoran♂",
  "farfetchd": "Farfetch'd",
  "mr-mime": "Mr. Mime",
  "ho-oh": "Ho-Oh",
  "mime-jr": "Mime Jr.",
  "porygon-z": "Porygon-Z",
  "flabebe": "Flabébé",
  "type-null": "Type: Null",
  "jangmo-o": "Jangmo-o",
  "hakamo-o": "Hakamo-o",
  "kommo-o": "Kommo-o",
  "mr-rime": "Mr. Rime",
  "sirfetchd": "Sirfetch'd",
  "wo-chien": "Wo-Chien",
  "chien-pao": "Chien-Pao",
  "ting-lu": "Ting-Lu",
  "chi-yu": "Chi-Yu",
  "deoxys-normal": "Deoxys",
  "wormadam-plant": "Wormadam",
  "giratina-altered": "Giratina",
  "shaymin-land": "Shaymin",
  "basculin-red-striped": "Basculin",
  "darmanitan-standard": "Darmanitan",
  "tornadus-incarnate": "Tornadus",
  "thundurus-incarnate": "Thundurus",
  "landorus-incarnate": "Landorus",
  "keldeo-ordinary": "Keldeo",
  "meloetta-aria": "Meloetta",
  "meowstic-male": "Meowstic",
  "aegislash-shield": "Aegislash",
  "pumpkaboo-average": "Pumpkaboo",
  "gourgeist-average": "Gourgeist",
  "zygarde-50": "Zygarde",
  "oricorio-baile": "Oricorio",
  "lycanroc-midday": "Lycanroc",
  "wishiwashi-solo": "Wishiwashi",
  "minior-red-meteor": "Minior",
  "mimikyu-disguised": "Mimikyu",
  "toxtricity-amped": "Toxtricity",
  "eiscue-ice": "Eiscue",
  "indeedee-male": "Indeedee",
  "morpeko-full-belly": "Morpeko",
  "urshifu-single-strike": "Urshifu",
  "basculegion-male": "Basculegion",
  "enamorus-incarnate": "Enamorus",
  "oinkologne-male": "Oinkologne",
  "maushold-family-of-four": "Maushold",
  "squawkabilly-green-plumage": "Squawkabilly",
  "palafin-zero": "Palafin",
  "tatsugiri-curly": "Tatsugiri",
  "dudunsparce-two-segment": "Dudunsparce",
};

const HYPHENATED_NAMES = new Set(["porygon-z", "ho-oh", "jangmo-o", "hakamo-o", "kommo-o", "wo-chien", "chien-pao", "ting-lu", "chi-yu"]);

function normalizeKey(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/♀/g, "f")
    .replace(/♂/g, "m")
    .replace(/[^a-z0-9]/g, "");
}

function formatDisplayName(slug) {
  if (DISPLAY_NAME_OVERRIDES[slug]) {
    return DISPLAY_NAME_OVERRIDES[slug];
  }
  const parts = slug.split("-").filter(Boolean);
  const joiner = HYPHENATED_NAMES.has(slug) ? "-" : " ";
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(joiner);
}

const IF_ID_OVERRIDES = {
  "oricorio-baile": 430,
  "meloetta-aria": 466,
};

function loadInfiniteFusionLookup() {
  if (!fs.existsSync(IF_SOURCE_PATH)) {
    throw new Error(`Missing IF speciesData.txt at ${IF_SOURCE_PATH}`);
  }
  const raw = fs.readFileSync(IF_SOURCE_PATH, "utf8");
  const loader = new Function(raw.replace(/export\s+const\s+species\s*=/, "return"));
  const list = loader();
  if (!Array.isArray(list)) {
    throw new Error("Parsed speciesData is not an array");
  }

  const byKey = new Map();
  const allIf = [];
  for (const entry of list) {
    if (
      entry &&
      entry.sprite_type === "base" &&
      typeof entry.id === "string" &&
      /^\d+$/.test(entry.id)
    ) {
      const ifId = Number(entry.id);
      if (ifId >= 1 && ifId <= 501) {
        const key = normalizeKey(entry.name);
        if (!byKey.has(key)) {
          byKey.set(key, ifId);
        }
        allIf.push({ ifId, name: String(entry.name), key });
      }
    }
  }
  return { byKey, allIf };
}

async function fetchAllPokemon() {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: GRAPHQL_QUERY }),
  });
  if (!res.ok) {
    throw new Error(`GraphQL HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  const list = json?.data?.pokemon;
  if (!Array.isArray(list)) {
    throw new Error("Missing data.pokemon array from GraphQL response");
  }
  return list;
}

function mapStatName(name) {
  switch (name) {
    case "hp":
      return "hp";
    case "attack":
      return "atk";
    case "defense":
      return "def";
    case "special-attack":
      return "spa";
    case "special-defense":
      return "spd";
    case "speed":
      return "spe";
    default:
      return null;
  }
}

async function main() {
  const { byKey: ifByKey, allIf } = loadInfiniteFusionLookup();
  console.log(`Loaded ${allIf.length} Infinite Fusion base species (1..501).`);

  const rows = await fetchAllPokemon();
  console.log(`Fetched ${rows.length} National Dex Pokemon from PokeAPI GraphQL.`);

  if (rows.length !== 1025) {
    throw new Error(`Expected 1025 Pokemon, received ${rows.length}`);
  }

  const matchedIfIds = new Set();
  const output = rows.map((row) => {
    const id = Number(row.id);
    const rawSlug = String(row.name);
    const displayName = formatDisplayName(rawSlug);

    // Match against IF lookup by explicit override, display name key, then raw slug key
    const candidates = [normalizeKey(displayName), normalizeKey(rawSlug)];
    let ifId = IF_ID_OVERRIDES[rawSlug] ?? null;
    if (ifId === null) {
      for (const key of candidates) {
        if (ifByKey.has(key)) {
          ifId = ifByKey.get(key);
          break;
        }
      }
    }
    if (ifId !== null) {
      matchedIfIds.add(ifId);
    }

    const stats = { hp: 50, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 };
    for (const s of row.pokemonstats || []) {
      const k = mapStatName(s?.stat?.name);
      if (k) stats[k] = Number(s.base_stat ?? 50);
    }

    const abilities = [];
    const hiddenAbilities = [];
    for (const a of row.pokemonabilities || []) {
      const abName = a?.ability?.name;
      if (!abName) continue;
      if (a.is_hidden) {
        if (!hiddenAbilities.includes(abName)) hiddenAbilities.push(abName);
      } else {
        if (!abilities.includes(abName)) abilities.push(abName);
      }
    }

    const types = (row.pokemontypes || [])
      .map((t) => String(t?.type?.name || "").toLowerCase())
      .filter(Boolean);

    return {
      id,
      ifId,
      gen: Number(row.pokemonspecy?.generation_id ?? 1),
      isLegendary: Boolean(row.pokemonspecy?.is_legendary),
      isMythical: Boolean(row.pokemonspecy?.is_mythical),
      name: displayName,
      types: types.length > 0 ? types : ["normal"],
      abilities,
      hiddenAbilities,
      stats,
    };
  });

  // Verify contiguous 1..1025
  for (let i = 0; i < 1025; i++) {
    if (output[i].id !== i + 1) {
      throw new Error(`Non-contiguous ID at index ${i}: got ${output[i].id}`);
    }
  }

  const unmatchedIf = allIf.filter((entry) => !matchedIfIds.has(entry.ifId));
  console.log(`Matched IF IDs: ${matchedIfIds.size}/${allIf.length}`);
  if (unmatchedIf.length > 0) {
    console.log("Unmatched IF entries:", unmatchedIf);
  }

  if (matchedIfIds.size < 494) {
    throw new Error(`Too few IF matches (${matchedIfIds.size}); expected >= 494`);
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(output), "utf8");

  const fileStat = fs.statSync(OUT_PATH);
  console.log(`Wrote ${output.length} Pokemon -> ${OUT_PATH} (${(fileStat.size / 1024).toFixed(1)} KB)`);

  const spotIds = [1, 6, 25, 29, 32, 122, 250, 282, 384, 448, 658, 887, 888, 1007, 1008, 1025];
  for (const sid of spotIds) {
    const s = output[sid - 1];
    console.log(
      `  #${String(s.id).padStart(4, "0")} ${s.name.padEnd(14, " ")} | Gen ${s.gen} | ifId=${String(s.ifId).padEnd(4, " ")} | ${s.types.join("/")}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
