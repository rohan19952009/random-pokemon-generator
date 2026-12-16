import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SITE = "https://randompokemongenerator.info";
const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const SPECIES_PATH = path.resolve(process.cwd(), "src", "lib", "fusion-species.json");

const TYPES = [
  "normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison",
  "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy",
];

const GENERATIONS = [
  { slug: "gen-1-kanto", label: "Generation 1 (Kanto #0001–#0151)", starterId: 1 },
  { slug: "gen-2-johto", label: "Generation 2 (Johto #0152–#0251)", starterId: 152 },
  { slug: "gen-3-hoenn", label: "Generation 3 (Hoenn #0252–#0386)", starterId: 252 },
  { slug: "gen-4-sinnoh", label: "Generation 4 (Sinnoh #0387–#0493)", starterId: 387 },
  { slug: "gen-5-unova", label: "Generation 5 (Unova #0494–#0649)", starterId: 495 },
  { slug: "gen-6-kalos", label: "Generation 6 (Kalos #0650–#0721)", starterId: 650 },
  { slug: "gen-7-alola", label: "Generation 7 (Alola #0722–#0809)", starterId: 722 },
  { slug: "gen-8-galar", label: "Generation 8 (Galar & Hisui #0810–#0905)", starterId: 810 },
  { slug: "gen-9-paldea", label: "Generation 9 (Paldea & Kitakami #0906–#1025)", starterId: 906 },
];

const PILOT_PARENT_IDS = [
  25, 6, 150, 94, 133, 197, 196, 149, 130, 143, 9, 3,
  248, 384, 282, 448, 445, 493, 658, 778, 887, 959, 1008, 122,
];

const PILOT_PAIR_IDS = [
  [25, 6], [6, 25],
  [197, 196], [196, 197],
  [150, 6], [6, 150],
  [448, 658], [658, 448],
  [94, 6], [6, 94],
  [25, 133], [133, 25],
  [384, 6], [6, 384],
  [1008, 6], [132, 433], [122, 94], [29, 25], [669, 282], [25, 25],
  [150, 448], [384, 888], [445, 212], [635, 483], [382, 484], [248, 530],
  [94, 282], [149, 248], [197, 384], [1, 7], [130, 466],
  [6, 1008], [197, 1007], [658, 887], [959, 987], [937, 6], [1005, 1006],
  [292, 302], [260, 823], [479, 395], [143, 94], [212, 462], [442, 205],
];

const FALLBACK_DATE = "2026-12-16";
const gitDateCache = new Map();

function gitLastMod(filePaths) {
  const key = filePaths.join("|");
  if (gitDateCache.has(key)) return gitDateCache.get(key);
  let latest = "";
  for (const rel of filePaths) {
    try {
      const out = execFileSync("git", ["log", "-1", "--format=%cs", "--", rel], {
        encoding: "utf8",
      }).trim();
      if (out && out > latest) latest = out;
    } catch {
      // Ignore missing git history on untracked file
    }
  }
  const resolved = latest || FALLBACK_DATE;
  gitDateCache.set(key, resolved);
  return resolved;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toPokemonSlug(name) {
  return name
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’.`:]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildUnifiedSitemap(speciesList) {
  const byId = new Map(speciesList.map((s) => [s.id, s]));
  const seen = new Set();
  const entries = [];

  const pushEntry = (routePath, sourceFiles, image = null) => {
    const loc = routePath === "/" ? `${SITE}/` : `${SITE}${routePath}`;
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push({
      loc,
      lastmod: gitLastMod(sourceFiles),
      image,
    });
  };

  // Tier 1: Core & Preset Generators
  pushEntry("/", ["src/app/page.tsx", "src/components/HomeGeneratorClient.tsx"], {
    url: `${SITE}/og-image.png`,
    title: "Random Pokémon Generator — Gen 1–9 Team & Nuzlocke Picker",
    caption: "Random Pokémon Generator supporting all 1,025 Gen 1–9 species.",
  });
  pushEntry("/nuzlocke-generator", ["src/app/nuzlocke-generator/page.tsx", "src/components/PresetRollerClient.tsx"]);
  pushEntry("/legendary-pokemon-generator", ["src/app/legendary-pokemon-generator/page.tsx", "src/components/PresetRollerClient.tsx"]);
  pushEntry("/starter-pokemon-generator", ["src/app/starter-pokemon-generator/page.tsx", "src/components/PresetRollerClient.tsx"]);
  pushEntry("/shiny-pokemon-generator", ["src/app/shiny-pokemon-generator/page.tsx", "src/components/PresetRollerClient.tsx"]);
  pushEntry("/pokemon", ["src/app/pokemon/page.tsx", "src/lib/fusion-species.json"]);
  pushEntry("/types", ["src/app/types/page.tsx", "src/lib/pseo-data.ts"]);
  pushEntry("/generations", ["src/app/generations/page.tsx", "src/lib/pseo-data.ts"]);
  pushEntry("/tools", ["src/app/tools/page.tsx"]);
  pushEntry("/games", ["src/app/games/page.tsx"]);
  pushEntry("/fusions", ["src/app/fusions/page.tsx", "src/lib/pseo-data.ts"]);

  // Trust & Legal
  pushEntry("/about", ["src/app/about/page.tsx"]);
  pushEntry("/credits", ["src/app/credits/page.tsx"]);
  pushEntry("/contact", ["src/app/contact/page.tsx"]);
  pushEntry("/how-it-works", ["src/app/how-it-works/page.tsx"]);
  pushEntry("/privacy-policy", ["src/app/privacy-policy/page.tsx"]);
  pushEntry("/terms-of-service", ["src/app/terms-of-service/page.tsx"]);

  // Interactive Tools & Mini-Games
  for (const slug of [
    "team-planner", "type-weakness", "compare", "iv-calculator",
    "catch-rate", "shiny-odds", "fusion-generator", "nickname-generator", "favorite-picker",
  ]) {
    pushEntry(`/tools/${slug}`, [`src/app/tools/${slug}/page.tsx`, `src/app/tools/${slug}/layout.tsx`]);
  }
  for (const slug of ["whos-that-pokemon", "pokemon-wordle", "smash-or-pass"]) {
    pushEntry(`/games/${slug}`, [`src/app/games/${slug}/page.tsx`, `src/app/games/${slug}/layout.tsx`]);
  }

  // 18 Type Hubs
  for (const t of TYPES) {
    pushEntry(`/types/${t}`, ["src/app/types/[type]/page.tsx", "src/lib/pseo-data.ts", "src/lib/fusion-species.json"]);
  }

  // 9 Generation Hubs
  for (const g of GENERATIONS) {
    pushEntry(`/generations/${g.slug}`, ["src/app/generations/[slug]/page.tsx", "src/lib/pseo-data.ts"], {
      url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${g.starterId}.png`,
      title: `${g.label} Artwork`,
      caption: `${g.label} starter preview artwork.`,
    });
  }

  // Pilot Parent Hubs
  for (const id of PILOT_PARENT_IDS) {
    const s = byId.get(id);
    if (!s) continue;
    pushEntry(
      `/pokemon/${toPokemonSlug(s.name)}/fusions`,
      ["src/app/pokemon/[slug]/fusions/page.tsx", "src/lib/seo-registry.ts"],
      {
        url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${s.id}.png`,
        title: `${s.name} Artwork`,
        caption: `${s.name} (#${String(s.id).padStart(4, "0")}) official artwork.`,
      }
    );
  }

  // Curated Directional Pairs
  for (const [hId, bId] of PILOT_PAIR_IDS) {
    const h = byId.get(hId);
    const b = byId.get(bId);
    if (!h || !b) continue;
    const hasIf = h.ifId !== null && b.ifId !== null;
    pushEntry(
      `/fusion/${toPokemonSlug(h.name)}/${toPokemonSlug(b.name)}`,
      ["src/app/fusion/[head]/[body]/page.tsx", "src/lib/seo-registry.ts"],
      {
        url: hasIf
          ? `https://sprites.pokemon-fusion-generator.org/custom/${h.ifId}.${b.ifId}.png`
          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${h.id}.png`,
        title: `${h.name} + ${b.name} Fusion`,
        caption: hasIf
          ? `Custom pixel fusion sprite combining ${h.name} head and ${b.name} body.`
          : `${h.name} + ${b.name} combination preview.`,
      }
    );
  }

  const urlsXml = entries
    .map((e) => {
      const imgBlock = e.image
        ? `\n    <image:image>\n      <image:loc>${escapeXml(e.image.url)}</image:loc>\n      <image:title>${escapeXml(e.image.title)}</image:title>\n      <image:caption>${escapeXml(e.image.caption)}</image:caption>\n    </image:image>`
        : "";
      return `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n    <lastmod>${e.lastmod}</lastmod>${imgBlock}\n  </url>`;
    })
    .join("\n");

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urlsXml}\n</urlset>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemapXml, "utf8");
  return entries.length;
}

function buildLlmsTxt(speciesList) {
  const llms = `# Random Pokemon Generator

> Interactive Random Pokémon Generator, Challenge-Run Roller, Calculators, Mini-Games, and Type/Generation Pokédex Hubs covering all ${speciesList.length} National Pokédex species (Gen 1 Kanto #0001 through Gen 9 Paldea #1025).

- Canonical Origin: ${SITE}/
- XML Sitemap: ${SITE}/sitemap.xml
- Full Spec: ${SITE}/llms-full.txt

## Core Randomizer & Challenge Preset Generators
- [Random Pokémon Generator](${SITE}/): Roll and filter all 1,025 Gen 1–9 species by region, type, count, and exclusions.
- [Nuzlocke Generator](${SITE}/nuzlocke-generator): Roll rule-compliant route encounters and 6-slot squads with Legendary exclusion.
- [Legendary & Mythical Generator](${SITE}/legendary-pokemon-generator): Roll Legendary and Mythical Pokémon across Gen 1–9.
- [Starter Pokémon Generator](${SITE}/starter-pokemon-generator): Roll random starters or 3-starter regional trios across 9 regions.
- [Shiny Pokémon Generator](${SITE}/shiny-pokemon-generator): Roll Shiny artwork targets linked to Gen 9 odds calculators.

## Calculators, Pokédex Hubs & Games
- [Pokémon Team Planner](${SITE}/tools/team-planner) | [Type Weakness Calculator](${SITE}/tools/type-weakness) | [Compare](${SITE}/tools/compare) | [IV Calculator](${SITE}/tools/iv-calculator) | [Catch Rate](${SITE}/tools/catch-rate) | [Shiny Odds](${SITE}/tools/shiny-odds)
- [Fusion Generator (Secondary Utility)](${SITE}/tools/fusion-generator) | [Fusion Encyclopedia](${SITE}/fusions)
- [All 1,025 Pokémon Directory](${SITE}/pokemon) | [All 18 Types](${SITE}/types) | [All 9 Generations](${SITE}/generations)
- [Who's That Pokémon](${SITE}/games/whos-that-pokemon) | [Pokémon Wordle](${SITE}/games/pokemon-wordle) | [Smash or Pass](${SITE}/games/smash-or-pass)
- [About](${SITE}/about) | [Credits](${SITE}/credits) | [Contact](${SITE}/contact) | [Methodology](${SITE}/how-it-works)
`;

  const bstOf = (s) => s.stats.hp + s.stats.atk + s.stats.def + s.stats.spa + s.stats.spd + s.stats.spe;
  const typeLines = TYPES.map((t) => {
    const matches = speciesList.filter((s) => s.types.includes(t));
    const avgBst = Math.round(matches.reduce((sum, s) => sum + bstOf(s), 0) / Math.max(1, matches.length));
    return `- ${t.toUpperCase()} (${SITE}/types/${t}): ${matches.length} species, Avg BST ${avgBst}`;
  }).join("\n");

  const llmsFull = `# Random Pokemon Generator — Verified Technical Reference\n\nOrigin: ${SITE}/\nSpecies Count: ${speciesList.length}\n\n## Type Counts & Averages\n${typeLines}\n`;

  fs.writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), llms, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "llms-full.txt"), llmsFull, "utf8");
}

function main() {
  const speciesList = JSON.parse(fs.readFileSync(SPECIES_PATH, "utf8"));
  const urlCount = buildUnifiedSitemap(speciesList);
  buildLlmsTxt(speciesList);
  console.log(`[generate-seo-assets] Unified sitemap.xml (${urlCount} canonical URLs, real git lastmod) + llms.txt generated.`);
}

main();
