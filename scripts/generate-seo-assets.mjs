import fs from "node:fs";
import path from "node:path";

const SITE = "https://randompokemongenerator.info";
const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const SITEMAPS_DIR = path.join(PUBLIC_DIR, "sitemaps");
const SPECIES_PATH = path.resolve(process.cwd(), "src", "lib", "fusion-species.json");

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
  // Encyclopedia showcase pairs
  [150, 448], [384, 888], [445, 212], [635, 483], [382, 484], [248, 530],
  [94, 282], [149, 248], [197, 384], [1, 7], [130, 466],
  [6, 1008], [197, 1007], [658, 887], [959, 987], [937, 6], [1005, 1006],
  [292, 302], [260, 823], [479, 395], [143, 94], [212, 462], [442, 205],
];

// Meaningful per-family content lastmod dates (avoiding blind daily reset)
const FAMILY_LASTMOD = {
  core: "2026-12-16",
  tools: "2026-12-16",
  legal: "2026-03-20",
  hubs: "2026-12-16",
  fusions: "2026-12-16",
  images: "2026-12-16",
};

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

function renderUrlset(entries) {
  const body = entries
    .map(
      (e) => `  <url>
    <loc>${escapeXml(`${SITE}${e.path}`)}</loc>
    <lastmod>${e.lastmod}</lastmod>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function renderImageUrlset(entries) {
  const body = entries
    .map(
      (e) => `  <url>
    <loc>${escapeXml(`${SITE}${e.path}`)}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <image:image>
      <image:loc>${escapeXml(e.imageUrl)}</image:loc>
      <image:title>${escapeXml(e.title)}</image:title>
      <image:caption>${escapeXml(e.caption)}</image:caption>
    </image:image>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
}

function buildSitemaps(speciesList) {
  const byId = new Map(speciesList.map((s) => [s.id, s]));

  const coreEntries = [
    { path: "/", lastmod: FAMILY_LASTMOD.core },
    { path: "/pokemon", lastmod: FAMILY_LASTMOD.core },
    { path: "/fusions", lastmod: FAMILY_LASTMOD.core },
    { path: "/types", lastmod: FAMILY_LASTMOD.hubs },
    { path: "/generations", lastmod: FAMILY_LASTMOD.hubs },
    { path: "/tools", lastmod: FAMILY_LASTMOD.tools },
    { path: "/games", lastmod: FAMILY_LASTMOD.tools },
    { path: "/how-it-works", lastmod: FAMILY_LASTMOD.core },
    { path: "/credits", lastmod: FAMILY_LASTMOD.core },
    { path: "/contact", lastmod: FAMILY_LASTMOD.core },
    { path: "/about", lastmod: FAMILY_LASTMOD.core },
    { path: "/privacy-policy", lastmod: FAMILY_LASTMOD.legal },
    { path: "/terms-of-service", lastmod: FAMILY_LASTMOD.legal },
  ];

  const toolsGamesEntries = [
    { path: "/tools/fusion-generator", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/team-planner", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/compare", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/iv-calculator", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/catch-rate", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/shiny-odds", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/type-weakness", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/nickname-generator", lastmod: FAMILY_LASTMOD.tools },
    { path: "/tools/favorite-picker", lastmod: FAMILY_LASTMOD.tools },
    { path: "/games/whos-that-pokemon", lastmod: FAMILY_LASTMOD.tools },
    { path: "/games/pokemon-wordle", lastmod: FAMILY_LASTMOD.tools },
    { path: "/games/smash-or-pass", lastmod: FAMILY_LASTMOD.tools },
  ];

  const parentHubEntries = PILOT_PARENT_IDS.map((id) => byId.get(id))
    .filter(Boolean)
    .map((s) => ({
      path: `/pokemon/${toPokemonSlug(s.name)}/fusions`,
      lastmod: FAMILY_LASTMOD.hubs,
    }));

  const hubsEntries = [
    ...TYPES.map((t) => ({ path: `/types/${t}`, lastmod: FAMILY_LASTMOD.hubs })),
    ...GENERATIONS.map((g) => ({ path: `/generations/${g.slug}`, lastmod: FAMILY_LASTMOD.hubs })),
    ...parentHubEntries,
  ];

  const seenPairs = new Set();
  const fusionEntries = [];
  const imageEntries = [
    {
      path: "/",
      lastmod: FAMILY_LASTMOD.core,
      imageUrl: `${SITE}/og-image.png`,
      title: "Random Pokemon Generator Preview",
      caption: "Random Pokemon Generator tool preview covering all 1,025 Gen 1-9 species.",
    },
  ];

  for (const id of PILOT_PARENT_IDS) {
    const s = byId.get(id);
    if (!s) continue;
    imageEntries.push({
      path: `/pokemon/${toPokemonSlug(s.name)}/fusions`,
      lastmod: FAMILY_LASTMOD.images,
      imageUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${s.id}.png`,
      title: `${s.name} Fusions Artwork`,
      caption: `${s.name} official artwork for Head and Body Pokémon fusion combinations.`,
    });
  }

  for (const [hId, bId] of PILOT_PAIR_IDS) {
    const key = `${hId}:${bId}`;
    if (seenPairs.has(key)) continue;
    const h = byId.get(hId);
    const b = byId.get(bId);
    if (!h || !b) continue;
    seenPairs.add(key);

    const route = `/fusion/${toPokemonSlug(h.name)}/${toPokemonSlug(b.name)}`;
    fusionEntries.push({ path: route, lastmod: FAMILY_LASTMOD.fusions });

    const hasIf = h.ifId !== null && b.ifId !== null;
    imageEntries.push({
      path: route,
      lastmod: FAMILY_LASTMOD.images,
      imageUrl: hasIf
        ? `https://sprites.pokemon-fusion-generator.org/custom/${h.ifId}.${b.ifId}.png`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${h.id}.png`,
      title: `${h.name} + ${b.name} Fusion Sprite`,
      caption: hasIf
        ? `Custom pixel fusion sprite uniting ${h.name} head and ${b.name} body.`
        : `${h.name} paired with ${b.name} for live Canvas Fusion generation.`,
    });
  }

  fs.mkdirSync(SITEMAPS_DIR, { recursive: true });
  fs.writeFileSync(path.join(SITEMAPS_DIR, "core.xml"), renderUrlset(coreEntries), "utf8");
  fs.writeFileSync(path.join(SITEMAPS_DIR, "tools-games.xml"), renderUrlset(toolsGamesEntries), "utf8");
  fs.writeFileSync(path.join(SITEMAPS_DIR, "hubs.xml"), renderUrlset(hubsEntries), "utf8");
  fs.writeFileSync(path.join(SITEMAPS_DIR, "fusions.xml"), renderUrlset(fusionEntries), "utf8");
  fs.writeFileSync(path.join(SITEMAPS_DIR, "images.xml"), renderImageUrlset(imageEntries), "utf8");

  const indexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${SITE}/sitemaps/core.xml</loc>
    <lastmod>${FAMILY_LASTMOD.core}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${SITE}/sitemaps/tools-games.xml</loc>
    <lastmod>${FAMILY_LASTMOD.tools}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${SITE}/sitemaps/hubs.xml</loc>
    <lastmod>${FAMILY_LASTMOD.hubs}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${SITE}/sitemaps/fusions.xml</loc>
    <lastmod>${FAMILY_LASTMOD.fusions}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${SITE}/sitemaps/images.xml</loc>
    <lastmod>${FAMILY_LASTMOD.images}</lastmod>
  </sitemap>
</sitemapindex>
`;

  // Both /sitemap.xml and /sitemap_index.xml serve the master sitemap index cleanly
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), indexXml, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap_index.xml"), indexXml, "utf8");

  const totalUrls =
    coreEntries.length + toolsGamesEntries.length + hubsEntries.length + fusionEntries.length;

  return {
    core: coreEntries.length,
    toolsGames: toolsGamesEntries.length,
    hubs: hubsEntries.length,
    fusions: fusionEntries.length,
    images: imageEntries.length,
    totalUrls,
  };
}

function buildLlmsTxt(speciesList) {
  const bstOf = (s) =>
    s.stats.hp + s.stats.atk + s.stats.def + s.stats.spa + s.stats.spd + s.stats.spe;

  const parentLinks = PILOT_PARENT_IDS.slice(0, 12)
    .map((id) => speciesList.find((s) => s.id === id))
    .filter(Boolean)
    .map((s) => `[${s.name} Fusions](${SITE}/pokemon/${toPokemonSlug(s.name)}/fusions)`)
    .join(", ");

  const llms = `# Random Pokemon Generator

> Interactive Pokédex & Fusion Lab covering all ${speciesList.length} National Pokédex Pokémon (Generations 1–9, #0001 Bulbasaur to #1025 Pecharunt), featuring 1,050,625 ordered fusion combinations (including self-fusions; 1,049,600 unique cross-species pairs), Team Builder, Calculators, Type/Generation Hubs, and Directional Fusion Guides.

- Canonical Origin: ${SITE}/
- Last Updated: ${FAMILY_LASTMOD.core}
- XML Sitemap Index: ${SITE}/sitemap.xml
- Full Reference Spec: ${SITE}/llms-full.txt

## Core Tools & Directory
- [Random Pokémon Generator](${SITE}/): Roll and filter Pokémon across Gen 1–9.
- [All-1,025 Pokémon Fusion Generator](${SITE}/tools/fusion-generator): Head × Body fusion sprites (494 Infinite Fusion base + Gen 1–9 Canvas Engine).
- [All 1,025 Pokémon Directory](${SITE}/pokemon): Browse every Pokémon by generation.
- [Fusion Encyclopedia](${SITE}/fusions): Curated top fusions & weighted formulas.
- [How Fusion Works](${SITE}/how-it-works): Exact 2/3 Head + 1/3 Body math & pipeline.
- [Featured Parent Hubs](${SITE}/pokemon): ${parentLinks}

## Specialized Tools & Games
- [Team Planner](${SITE}/tools/team-planner), [Compare](${SITE}/tools/compare), [Type Weakness](${SITE}/tools/type-weakness), [IV Calculator](${SITE}/tools/iv-calculator), [Catch Rate](${SITE}/tools/catch-rate), [Shiny Odds](${SITE}/tools/shiny-odds), [Nickname Generator](${SITE}/tools/nickname-generator), [Favorite Picker](${SITE}/tools/favorite-picker)
- [Who's That Pokémon](${SITE}/games/whos-that-pokemon), [Pokémon Wordle](${SITE}/games/pokemon-wordle), [Smash or Pass](${SITE}/games/smash-or-pass)
`;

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
    const matches = speciesList.filter((s) => s.gen === idx + 1);
    const avgBst = Math.round(
      matches.reduce((sum, s) => sum + bstOf(s), 0) / Math.max(1, matches.length)
    );
    return `- **${g.label}** (${SITE}/generations/${g.slug}): ${matches.length} species, Avg BST ${avgBst}`;
  }).join("\n");

  const llmsFull = `# Random Pokemon Generator — Full Technical Reference

Source: ${SITE}/
Dataset Coverage: ${speciesList.length} Pokémon (Gen 1 Kanto #0001 through Gen 9 Paldea #1025)
Last Verified: ${FAMILY_LASTMOD.core}

## Type Hubs
${typeLines}

## Generation Hubs
${genLines}
`;

  return { llms, llmsFull };
}

function main() {
  const speciesList = JSON.parse(fs.readFileSync(SPECIES_PATH, "utf8"));
  const counts = buildSitemaps(speciesList);
  const { llms, llmsFull } = buildLlmsTxt(speciesList);

  fs.writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), llms, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "llms-full.txt"), llmsFull, "utf8");

  console.log(
    `[generate-seo-assets] Generated modular sitemaps (totalUrls=${counts.totalUrls}, core=${counts.core}, toolsGames=${counts.toolsGames}, hubs=${counts.hubs}, fusions=${counts.fusions}, images=${counts.images}) + llms.txt + llms-full.txt (${speciesList.length} species)`
  );
}

main();
