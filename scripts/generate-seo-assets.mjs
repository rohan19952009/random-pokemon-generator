import fs from "node:fs";
import path from "node:path";

const SITE = "https://randompokemongenerator.info";
const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const SPECIES_PATH = path.resolve(process.cwd(), "src", "lib", "fusion-species.json");
const LASTMOD = new Date().toISOString().slice(0, 10);

const TYPES = [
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

const GENERATIONS = [
  { slug: "gen-1-kanto", label: "Generation 1 (Kanto #0001–#0151)" },
  { slug: "gen-2-johto", label: "Generation 2 (Johto #0152–#0251)" },
  { slug: "gen-3-hoenn", label: "Generation 3 (Hoenn #0252–#0386)" },
  { slug: "gen-4-sinnoh", label: "Generation 4 (Sinnoh #0387–#0493)" },
  { slug: "gen-5-unova", label: "Generation 5 (Unova #0494–#0649)" },
  { slug: "gen-6-kalos", label: "Generation 6 (Kalos #0650–#0721)" },
  { slug: "gen-7-alola", label: "Generation 7 (Alola #0722–#0809)" },
  { slug: "gen-8-galar", label: "Generation 8 (Galar & Hisui #0810–#0905)" },
  { slug: "gen-9-paldea", label: "Generation 9 (Paldea & Kitakami #0906–#1025)" },
];

const STATIC_ROUTES = [
  { path: "/", priority: "1.0" },
  { path: "/tools/fusion-generator", priority: "0.95" },
  { path: "/fusions", priority: "0.95" },
  { path: "/types", priority: "0.90" },
  { path: "/generations", priority: "0.90" },
  { path: "/tools", priority: "0.85" },
  { path: "/tools/team-planner", priority: "0.85" },
  { path: "/tools/compare", priority: "0.80" },
  { path: "/tools/iv-calculator", priority: "0.80" },
  { path: "/tools/catch-rate", priority: "0.80" },
  { path: "/tools/shiny-odds", priority: "0.80" },
  { path: "/tools/type-weakness", priority: "0.85" },
  { path: "/tools/nickname-generator", priority: "0.75" },
  { path: "/tools/favorite-picker", priority: "0.75" },
  { path: "/games", priority: "0.80" },
  { path: "/games/whos-that-pokemon", priority: "0.75" },
  { path: "/games/pokemon-wordle", priority: "0.75" },
  { path: "/games/smash-or-pass", priority: "0.75" },
  { path: "/about", priority: "0.60" },
  { path: "/privacy-policy", priority: "0.40" },
  { path: "/terms-of-service", priority: "0.40" },
];

function buildSitemapXml() {
  const allEntries = [
    ...STATIC_ROUTES,
    ...TYPES.map((t) => ({ path: `/types/${t}`, priority: "0.85" })),
    ...GENERATIONS.map((g) => ({ path: `/generations/${g.slug}`, priority: "0.85" })),
  ];

  const urlsXml = allEntries
    .map(
      (entry) => `  <url>
    <loc>${SITE}${entry.path}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join("\n");

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>
`;

  const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${SITE}/sitemap.xml</loc>
    <lastmod>${LASTMOD}</lastmod>
  </sitemap>
</sitemapindex>
`;

  return { sitemapXml, sitemapIndexXml, count: allEntries.length };
}

function buildLlmsTxt(speciesCount) {
  return `# Random Pokemon Generator

> Interactive Pokédex Lab covering all ${speciesCount} National Pokédex species (Generations 1–9, #0001 Bulbasaur to #1025 Pecharunt), featuring an All-1,025 Pokémon Fusion Generator (1,050,625 combinations), Team Builder, IV & Catch Rate Calculators, 18 Type Matchup Hubs, and 9 Regional Generation Hubs.

- Canonical Origin: ${SITE}
- Last Updated: ${LASTMOD}
- Full Reference Spec: ${SITE}/llms-full.txt
- XML Sitemap: ${SITE}/sitemap.xml

## Core Interactive Tools
- [Random Pokémon Generator](${SITE}/): Filter and roll random Pokémon across Generations 1–9 by region, elemental type, count, Legendary, and Mythical flags.
- [All-1,025 Pokémon Fusion Generator](${SITE}/tools/fusion-generator): Fuse any two Gen 1–9 Pokémon using Infinite Fusion Vault Sprites (494 base species) plus real-time client-side Canvas Fusion synthesis (Splice + Recolor, Palette Swap, Hybrid Blend).
- [Fusion Encyclopedia](${SITE}/fusions): Curated competitive S+ tier, iconic classics, Gen 9 Paradox/Paldea pairings, and exact stat & typing formulas.
- [Pokémon Team Planner](${SITE}/tools/team-planner): Build a 6-Pokémon roster with defensive weakness & offensive coverage audits.
- [Type Weakness Calculator](${SITE}/tools/type-weakness): Single and dual-type Gen 9 defensive multiplier analyzer.
- [Pokémon Compare](${SITE}/tools/compare): Side-by-side base stat and typing comparison.
- [IV Calculator](${SITE}/tools/iv-calculator): Estimate Individual Values from stats, level, nature, and EVs.
- [Catch Rate Calculator](${SITE}/tools/catch-rate): Gen 9 capture probability calculator across Poké Ball types and status conditions.
- [Shiny Odds Calculator](${SITE}/tools/shiny-odds): Shiny encounter odds for Masuda Method, Outbreaks, Shiny Charm, and Sandwiches.
- [Nickname Generator](${SITE}/tools/nickname-generator) & [Favorite Picker](${SITE}/tools/favorite-picker): Creative utilities.

## Pokédex Hubs
- [All 18 Pokémon Types Directory](${SITE}/types): ${TYPES.map((t) => `${t} (${SITE}/types/${t})`).join(", ")}
- [All 9 Pokémon Generations Directory](${SITE}/generations): ${GENERATIONS.map((g) => `${g.slug} (${SITE}/generations/${g.slug})`).join(", ")}

## Interactive Games
- [Who's That Pokémon?](${SITE}/games/whos-that-pokemon)
- [Pokémon Wordle](${SITE}/games/pokemon-wordle)
- [Smash or Pass](${SITE}/games/smash-or-pass)
`;
}

function buildLlmsFullTxt(speciesList) {
  const bstOf = (s) =>
    s.stats.hp + s.stats.atk + s.stats.def + s.stats.spa + s.stats.spd + s.stats.spe;

  const typeLines = TYPES.map((t) => {
    const matches = speciesList.filter((s) => s.types.includes(t));
    const avgBst = Math.round(
      matches.reduce((sum, s) => sum + bstOf(s), 0) / Math.max(1, matches.length)
    );
    const top3 = [...matches]
      .sort((a, b) => bstOf(b) - bstOf(a))
      .slice(0, 3)
      .map((s) => `${s.name} (#${s.id}, BST ${bstOf(s)})`)
      .join(", ");
    return `- **${t.toUpperCase()}** (${SITE}/types/${t}): ${matches.length} species, Avg BST ${avgBst}. Top BST: ${top3}`;
  }).join("\n");

  const genLines = GENERATIONS.map((g, idx) => {
    const genNum = idx + 1;
    const matches = speciesList.filter((s) => s.gen === genNum);
    const avgBst = Math.round(
      matches.reduce((sum, s) => sum + bstOf(s), 0) / Math.max(1, matches.length)
    );
    return `- **${g.label}** (${SITE}/generations/${g.slug}): ${matches.length} species, Avg BST ${avgBst}`;
  }).join("\n");

  return `# Random Pokemon Generator — Full AI & Technical Reference

Source: ${SITE}
Dataset Coverage: All ${speciesList.length} National Pokédex Pokémon (Gen 1 Kanto #0001 through Gen 9 Paldea #1025)
Last Verified: ${LASTMOD}

## Pokémon Fusion Formula Specification
When fusing Head Pokémon (H) and Body Pokémon (B) in Infinite Fusion & Cross-Gen Canvas Mode:
- **Primary Type**: Inherited from Head Pokémon's primary type.
- **Secondary Type**: Inherited from Body Pokémon's secondary type (or primary type when Body is monotype), deduplicated if identical to Primary Type.
- **Head-Governed Base Stats (2/3 Head + 1/3 Body)**:
  - HP = floor((2 * H.hp + B.hp) / 3)
  - Sp. Atk = floor((2 * H.spa + B.spa) / 3)
  - Sp. Def = floor((2 * H.spd + B.spd) / 3)
- **Body-Governed Base Stats (2/3 Body + 1/3 Head)**:
  - Attack = floor((2 * B.atk + H.atk) / 3)
  - Defense = floor((2 * B.def + H.def) / 3)
  - Speed = floor((2 * B.spe + H.spe) / 3)
- **Visual Synthesis Tiers**:
  1. Custom Community Pixel Sprite (R2 CDN) when both H and B belong to the 494 matched Infinite Fusion species.
  2. Autogenerated Infinite Fusion Sprite fallback from R2 CDN.
  3. Real-time HTML5 Canvas Fusion Engine (Splice + Recolor, Palette Swap, Hybrid Blend) using CORS official artwork for all 1,050,625 Gen 1–9 pairs.

## All 18 Pokémon Type Hubs
${typeLines}

## All 9 Pokémon Generation Hubs
${genLines}
`;
}

function main() {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  const speciesList = JSON.parse(fs.readFileSync(SPECIES_PATH, "utf8"));
  const { sitemapXml, sitemapIndexXml, count } = buildSitemapXml();

  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemapXml, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap_index.xml"), sitemapIndexXml, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), buildLlmsTxt(speciesList.length), "utf8");
  fs.writeFileSync(
    path.join(PUBLIC_DIR, "llms-full.txt"),
    buildLlmsFullTxt(speciesList),
    "utf8"
  );

  console.log(
    `Generated sitemap.xml (${count} canonical URLs), sitemap_index.xml, llms.txt, and llms-full.txt (${speciesList.length} Pokémon).`
  );
}

main();
