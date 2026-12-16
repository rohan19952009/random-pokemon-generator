import fs from "node:fs";
import path from "node:path";

const ORIGIN = "https://randompokemongenerator.info";

async function fetchText(url) {
  const res = await fetch(url);
  return { status: res.status, text: await res.text(), headers: res.headers };
}

const indexRes = await fetchText(`${ORIGIN}/sitemap.xml`);
if (indexRes.status !== 200) throw new Error(`sitemap.xml status=${indexRes.status}`);

const allUrls = new Set();
if (indexRes.text.includes("<sitemapindex")) {
  const childSitemaps = [...indexRes.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log("Live child sitemaps:", childSitemaps.length, childSitemaps);
  for (const smUrl of childSitemaps) {
    const sm = await fetchText(smUrl);
    if (sm.status !== 200) throw new Error(`${smUrl} status=${sm.status}`);
    const locs = [...sm.text.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    locs.forEach((u) => allUrls.add(u));
  }
} else {
  const locs = [...indexRes.text.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  locs.forEach((u) => allUrls.add(u));
}
console.log("Total live unique sitemap URLs:", allUrls.size);
if (allUrls.size === 0) throw new Error("No URLs parsed from sitemap.xml");

const liveRows = [];
let issues = 0;
for (const url of allUrls) {
  const { status, text } = await fetchText(url);
  const canon = (text.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || "";
  const title = (text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
  const h1Count = (text.match(/<h1[\s>]/gi) || []).length;
  const expectedNoSlash = url.endsWith("/") && url !== `${ORIGIN}/` ? url.slice(0, -1) : url;
  const canonOk = canon === url || (url === `${ORIGIN}/` && canon === ORIGIN) || canon === expectedNoSlash;
  if (status !== 200 || !canonOk || h1Count !== 1 || !title) {
    issues++;
    console.log("LIVE ISSUE:", { url, status, canon, h1Count, title });
  }
  liveRows.push({ url, status, canon, h1Count, title });
}

// Verify genuine 404
const notFoundRes = await fetch(`${ORIGIN}/invalid-pokemon-slug-regression-404`);
if (notFoundRes.status !== 404) {
  issues++;
  console.log("LIVE ISSUE: Expected 404, got", notFoundRes.status);
}

console.log(`Live check complete: verified=${liveRows.length} issues=${issues} (404 check=${notFoundRes.status})`);
fs.writeFileSync(path.resolve("seo-audit/live-postdeploy-crawl.json"), JSON.stringify(liveRows, null, 2));
if (issues > 0) process.exit(1);
