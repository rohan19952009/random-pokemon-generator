import fs from "node:fs";
import path from "node:path";

const ORIGIN = "https://randompokemongenerator.info";
const sm = fs.readFileSync(path.resolve("public/sitemap.xml"), "utf8");
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const rows = [];
for (const url of urls) {
  const res = await fetch(url);
  const html = await res.text();
  const title = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
  const desc =
    (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || "";
  const canon =
    (html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || "";
  const robots =
    (html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i) || [])[1] ||
    "index, follow";
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  );
  const jsonLds = [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi
    ),
  ];
  const expectedCanon = url === `${ORIGIN}/` ? ORIGIN : url;
  const canonOk = canon === expectedCanon || canon === url;
  rows.push({
    url,
    status: res.status,
    canonOk,
    canon,
    titleLen: title.length,
    descLen: desc.length,
    h1Count: h1s.length,
    h1: h1s[0] || "",
    robots,
    jsonLdCount: jsonLds.length,
    htmlBytes: Buffer.byteLength(html, "utf8"),
    title,
    desc,
  });
}

fs.writeFileSync(
  path.resolve("seo-audit/baseline-crawl.json"),
  JSON.stringify(rows, null, 2)
);

const probs = rows.filter(
  (r) =>
    r.status !== 200 ||
    !r.canonOk ||
    r.h1Count !== 1 ||
    !r.title ||
    !r.desc ||
    r.robots.includes("noindex")
);
console.log(`CRAWLED=${rows.length} PROBLEMS=${probs.length}`);
for (const p of probs) console.log("PROB:", JSON.stringify(p));
console.log("NO_JSONLD:", rows.filter((r) => r.jsonLdCount === 0).map((r) => r.url));
console.log("DUP_TITLES:", rows.length - new Set(rows.map((r) => r.title)).size);
console.log("DUP_DESCS:", rows.length - new Set(rows.map((r) => r.desc)).size);
