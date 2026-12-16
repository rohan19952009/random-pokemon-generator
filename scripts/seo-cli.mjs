import fs from "node:fs";
import path from "node:path";

const ORIGIN = "https://randompokemongenerator.info";
const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "out");
const PUBLIC_DIR = path.join(ROOT, "public");
const SPECIES_PATH = path.join(ROOT, "src", "lib", "fusion-species.json");

const mode = (process.argv[2] || "test").toLowerCase();

function walkHtmlFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkHtmlFiles(full, base));
    } else if (entry.name.endsWith(".html")) {
      const rel = path.relative(base, full).replace(/\\/g, "/");
      if (rel === "404.html" || rel === "_not-found.html" || rel.startsWith("_")) continue;
      const route =
        rel === "index.html"
          ? "/"
          : rel.endsWith("/index.html")
            ? `/${rel.slice(0, -"/index.html".length)}`
            : `/${rel.slice(0, -".html".length)}`;
      results.push({ full, rel, route });
    }
  }
  return results;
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

function indefiniteArticle(phrase) {
  const clean = phrase.trim();
  const firstToken = clean.split(/[\s/\-]+/)[0] || clean;
  const lower = firstToken.toLowerCase();
  if (/^(uni|use|user|usu|eu|one|once)/.test(lower)) return "a";
  if (/^(hour|honest|honor|heir|herb)/.test(lower)) return "an";
  if (/^(hp|iv|ev|s\+?|st|x|f|h|l|m|n|r)$/i.test(firstToken)) return "an";
  return /^[aeiou]/i.test(lower) ? "an" : "a";
}

function checkMetadataAndCanonical(pages) {
  const errors = [];
  const titles = new Map();
  const descs = new Map();

  for (const page of pages) {
    const html = fs.readFileSync(page.full, "utf8");
    const title = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
    const desc =
      (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || "";
    const canon =
      (html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || "";
    const robots =
      (html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i) || [])[1] || "";
    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    const mainCount = (html.match(/<main[\s>]/gi) || []).length;

    if (!title) errors.push(`${page.route}: missing <title>`);
    if (title.includes("Random Pokemon Generator | Random Pokemon Generator")) {
      errors.push(`${page.route}: double-branded title "${title}"`);
    }
    if (title.includes("Official #1") || title.includes("Official Pokémon")) {
      errors.push(`${page.route}: misleading superlative/trademark claim in title "${title}"`);
    }
    if (title.length > 85) errors.push(`${page.route}: title too long (${title.length})`);

    if (!desc) errors.push(`${page.route}: missing meta description`);
    else if (desc.length < 75 || desc.length > 175) {
      errors.push(`${page.route}: description length ${desc.length} out of [75..175]`);
    }

    const expected = page.route === "/" ? `${ORIGIN}/` : `${ORIGIN}${page.route}`;
    if (canon !== expected && !(page.route === "/" && canon === ORIGIN)) {
      errors.push(`${page.route}: canonical mismatch got="${canon}" expected="${expected}"`);
    }
    if (page.route !== "/" && (canon === ORIGIN || canon === `${ORIGIN}/`)) {
      errors.push(`${page.route}: child page inherited homepage canonical`);
    }
    if (robots.includes("noindex")) {
      errors.push(`${page.route}: unexpected noindex directive in production build`);
    }
    if (h1Count !== 1) {
      errors.push(`${page.route}: expected exactly 1 <h1>, found ${h1Count}`);
    }
    if (mainCount !== 1) {
      errors.push(`${page.route}: expected exactly 1 <main> landmark, found ${mainCount}`);
    }
    if (/\?head=/.test(html)) {
      errors.push(`${page.route}: found parameterized ?head= crawl link in static HTML`);
    }
    if (/(file|globe|next|vercel|window)\.svg|temp-random-pokemon-generator\.webp/.test(html)) {
      errors.push(`${page.route}: found deleted leftover starter asset reference`);
    }

    const badGrammar = html.match(
      /\ban\s+(Dark|Fire|Water|Grass|Ghost|Dragon|Psychic|Fairy|Fighting|Normal|Poison|Ground|Flying|Bug|Rock|Steel)\b/g
    );
    if (badGrammar) {
      errors.push(`${page.route}: grammar issue (${badGrammar.join(", ")})`);
    }

    titles.set(title, (titles.get(title) || []).concat(page.route));
    descs.set(desc, (descs.get(desc) || []).concat(page.route));
  }

  for (const [t, list] of titles) {
    if (list.length > 1) errors.push(`Duplicate title "${t}": ${list.join(", ")}`);
  }
  for (const [d, list] of descs) {
    if (list.length > 1) errors.push(`Duplicate description: ${list.join(", ")}`);
  }
  return errors;
}

function checkSchemas(pages) {
  const errors = [];
  for (const page of pages) {
    const html = fs.readFileSync(page.full, "utf8");
    const blocks = [
      ...html.matchAll(
        /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi
      ),
    ];
    if (blocks.length === 0) {
      errors.push(`${page.route}: zero JSON-LD blocks`);
      continue;
    }
    for (const m of blocks) {
      try {
        const parsed = JSON.parse(m[1]);
        const items = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed["@graph"])
            ? parsed["@graph"]
            : [parsed];
        for (const item of items) {
          if (!item["@type"]) errors.push(`${page.route}: JSON-LD missing @type`);
          if (item["@type"] === "AggregateRating") {
            errors.push(`${page.route}: unexpected AggregateRating schema`);
          }
        }
      } catch (e) {
        errors.push(`${page.route}: invalid JSON-LD (${e.message})`);
      }
    }
  }
  return errors;
}

function checkInternalLinks(pages) {
  const validRoutes = new Set(pages.map((p) => p.route));
  const inbound = new Map(pages.map((p) => [p.route, 0]));
  const errors = [];
  let totalLinks = 0;

  for (const page of pages) {
    const html = fs.readFileSync(page.full, "utf8");
    const hrefs = [...html.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]);
    const seenOut = new Set();
    for (const raw of hrefs) {
      totalLinks++;
      if (
        raw.startsWith("/_next") ||
        raw.startsWith("/sprites") ||
        raw.endsWith(".webp") ||
        raw.endsWith(".png") ||
        raw.endsWith(".ico") ||
        raw.endsWith(".xml") ||
        raw.endsWith(".txt") ||
        raw.endsWith(".webmanifest")
      ) {
        continue;
      }
      const norm = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
      if (!validRoutes.has(norm)) {
        errors.push(`${page.route}: broken internal link "${raw}"`);
      } else if (norm !== page.route && !seenOut.has(norm)) {
        seenOut.add(norm);
        inbound.set(norm, (inbound.get(norm) || 0) + 1);
      }
    }
  }

  for (const page of pages) {
    if (page.route !== "/" && (inbound.get(page.route) || 0) === 0) {
      errors.push(`${page.route}: orphan page (0 inbound internal links)`);
    }
  }
  return { errors, totalLinks };
}

function checkImages(pages) {
  const errors = [];
  let checkedImgs = 0;
  for (const page of pages) {
    const html = fs.readFileSync(page.full, "utf8");
    const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)];
    for (const m of imgs) {
      checkedImgs++;
      const attrs = m[1];
      const altMatch = attrs.match(/\balt="([^"]*)"/i);
      const srcMatch = attrs.match(/\bsrc="([^"]*)"/i);
      const src = srcMatch ? srcMatch[1] : "";
      if (!src) errors.push(`${page.route}: <img> missing src`);
      if (!altMatch || altMatch[1].trim() === "") {
        errors.push(`${page.route}: <img> missing non-empty alt (${src})`);
      }
      if (src.startsWith("/") && !fs.existsSync(path.join(PUBLIC_DIR, src))) {
        errors.push(`${page.route}: local image missing on disk (${src})`);
      }
    }
  }
  return { errors, checkedImgs };
}

function checkSitemaps(pages) {
  const validUrls = new Set(
    pages.map((p) => (p.route === "/" ? `${ORIGIN}/` : `${ORIGIN}${p.route}`))
  );
  const errors = [];
  const smPath = path.join(PUBLIC_DIR, "sitemap.xml");
  if (!fs.existsSync(smPath)) return { errors: ["public/sitemap.xml missing"], urlCount: 0, childCount: 0 };

  const xml = fs.readFileSync(smPath, "utf8");
  if (Buffer.byteLength(xml, "utf8") > 50 * 1024 * 1024) errors.push("sitemap.xml exceeds 50MB limit");
  if (/<priority>|<changefreq>/.test(xml)) errors.push("sitemap.xml contains deprecated <priority> or <changefreq> tags");

  const locs = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.length === 0) errors.push("sitemap.xml contains 0 URLs");
  if (locs.length > 50000) errors.push("sitemap.xml exceeds 50,000 URL limit");

  const seenUrls = new Set();
  for (const loc of locs) {
    if (!loc.startsWith(`${ORIGIN}/`)) errors.push(`sitemap.xml: invalid host in loc ${loc}`);
    if (!validUrls.has(loc)) errors.push(`sitemap.xml: URL not found in built HTML ${loc}`);
    if (seenUrls.has(loc)) errors.push(`Duplicate URL in sitemap.xml: ${loc}`);
    seenUrls.add(loc);
  }
  return { errors, urlCount: seenUrls.size, childCount: 1 };
}

function checkDataAndRegressionTests() {
  const species = JSON.parse(fs.readFileSync(SPECIES_PATH, "utf8"));
  const errors = [];

  if (species.length !== 1025) errors.push(`Expected 1025 species, got ${species.length}`);
  const slugs = new Set();
  for (const s of species) {
    const slug = toPokemonSlug(s.name);
    if (!slug || /[^a-z0-9-]/.test(slug)) {
      errors.push(`Invalid slug "${slug}" for ${s.name}`);
    }
    if (slugs.has(slug)) errors.push(`Slug collision "${slug}" on ${s.name}`);
    slugs.add(slug);
  }

  const requiredSlugs = [
    ["Mr. Mime", "mr-mime"],
    ["Mime Jr.", "mime-jr"],
    ["Farfetch'd", "farfetchd"],
    ["Sirfetch'd", "sirfetchd"],
    ["Type: Null", "type-null"],
    ["Ho-Oh", "ho-oh"],
    ["Porygon-Z", "porygon-z"],
    ["Nidoran♀", "nidoran-f"],
    ["Nidoran♂", "nidoran-m"],
    ["Flabébé", "flabebe"],
  ];
  for (const [name, exp] of requiredSlugs) {
    if (toPokemonSlug(name) !== exp) {
      errors.push(`Slug regression failed for ${name}: got ${toPokemonSlug(name)}`);
    }
  }

  if (indefiniteArticle("Dark / Psychic fusion") !== "a") errors.push("indefiniteArticle Dark failed");
  if (indefiniteArticle("Electric / Flying fusion") !== "an") errors.push("indefiniteArticle Electric failed");
  if (indefiniteArticle("S+ Tier") !== "an") errors.push("indefiniteArticle S+ failed");

  const requiredRoutes = [
    "/fusion/pikachu/charizard",
    "/fusion/charizard/pikachu",
    "/fusion/umbreon/espeon",
    "/fusion/espeon/umbreon",
    "/fusion/lucario/greninja",
    "/fusion/miraidon/charizard",
    "/fusion/gengar/charizard",
    "/fusion/ditto/chingling",
    "/fusion/mr-mime/gengar",
    "/fusion/nidoran-f/pikachu",
    "/fusion/flabebe/gardevoir",
    "/fusion/pikachu/pikachu",
    "/pokemon/pikachu/fusions",
    "/pokemon/mr-mime/fusions",
    "/how-it-works",
    "/credits",
    "/contact",
    "/nuzlocke-generator",
    "/legendary-pokemon-generator",
    "/starter-pokemon-generator",
    "/shiny-pokemon-generator",
  ];
  for (const r of requiredRoutes) {
    const fp = path.join(OUT_DIR, `${r.slice(1)}.html`);
    if (!fs.existsSync(fp)) errors.push(`Missing built regression route ${r} (${fp})`);
  }
  return errors;
}

function checkPerformanceBudgets() {
  const warnings = [];
  const errors = [];
  const homePath = path.join(OUT_DIR, "index.html");
  if (fs.existsSync(homePath)) {
    const htmlKb = Math.round(fs.statSync(homePath).size / 1024);
    if (htmlKb > 350) errors.push(`Homepage HTML ${htmlKb}KB exceeds 350KB threshold`);
  }
  const notFound = path.join(OUT_DIR, "404.html");
  if (!fs.existsSync(notFound)) errors.push("out/404.html missing");
  return { errors, warnings };
}

function main() {
  const pages = walkHtmlFiles(OUT_DIR);
  if (pages.length === 0) {
    console.error("ERROR: No built HTML pages in out/. Run npm run build first.");
    process.exit(1);
  }

  let allErrors = [];
  if (mode === "metadata" || mode === "canonical" || mode === "audit" || mode === "validate" || mode === "test") {
    const metaErrs = checkMetadataAndCanonical(pages);
    console.log(`[seo:${mode}] Metadata & Canonical checked across ${pages.length} pages -> ${metaErrs.length} issues`);
    allErrors.push(...metaErrs);
  }
  if (mode === "schema" || mode === "audit" || mode === "validate" || mode === "test") {
    const schErrs = checkSchemas(pages);
    console.log(`[seo:schema] JSON-LD validated across ${pages.length} pages -> ${schErrs.length} issues`);
    allErrors.push(...schErrs);
  }
  if (mode === "links" || mode === "audit" || mode === "validate" || mode === "test") {
    const { errors: linkErrs, totalLinks } = checkInternalLinks(pages);
    console.log(`[seo:links] Verified ${totalLinks} internal HTML links -> ${linkErrs.length} broken`);
    allErrors.push(...linkErrs);
  }
  if (mode === "images" || mode === "audit" || mode === "validate" || mode === "test") {
    const { errors: imgErrs, checkedImgs } = checkImages(pages);
    console.log(`[seo:images] Verified ${checkedImgs} static <img> elements -> ${imgErrs.length} issues`);
    allErrors.push(...imgErrs);
  }
  if (mode === "sitemap" || mode === "audit" || mode === "validate" || mode === "test") {
    const { errors: smErrs, urlCount, childCount } = checkSitemaps(pages);
    console.log(`[seo:sitemap] Verified ${childCount} child sitemaps (${urlCount} unique canonical URLs) -> ${smErrs.length} issues`);
    allErrors.push(...smErrs);
  }
  if (mode === "performance" || mode === "audit" || mode === "test") {
    const { errors: perfErrs } = checkPerformanceBudgets();
    console.log(`[seo:performance] Static budget & 404.html check -> ${perfErrs.length} issues`);
    allErrors.push(...perfErrs);
  }
  if (mode === "validate" || mode === "test") {
    const regErrs = checkDataAndRegressionTests();
    console.log(`[seo:regression] Data integrity, 1,025 unique slugs, grammar & pair regression -> ${regErrs.length} issues`);
    allErrors.push(...regErrs);
  }

  if (allErrors.length > 0) {
    console.error("\nFAILED CHECKS:");
    for (const e of allErrors) console.error(" -", e);
    process.exit(1);
  }
  console.log(`\nALL CHECKS PASSED cleanly (${pages.length} indexable static pages verified).`);
}

main();
