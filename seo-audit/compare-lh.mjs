import fs from "node:fs";
import path from "node:path";

const files = [
  "seo-audit/baseline-home-desktop.json",
  "seo-audit/after-home-desktop.json",
  "seo-audit/baseline-home-mobile.json",
  "seo-audit/after-home-mobile.json",
  "seo-audit/baseline-fusion-mobile.json",
  "seo-audit/after-fusion-mobile.json",
  "seo-audit/after-pair-mobile.json",
];

for (const f of files) {
  const full = path.resolve(f);
  if (!fs.existsSync(full)) continue;
  const lhr = JSON.parse(fs.readFileSync(full, "utf8"));
  const c = lhr.categories || {};
  const a = lhr.audits || {};
  console.log(
    `${f.padEnd(42)} | P=${Math.round((c.performance?.score || 0) * 100)} A=${Math.round((c.accessibility?.score || 0) * 100)} BP=${Math.round((c["best-practices"]?.score || 0) * 100)} SEO=${Math.round((c.seo?.score || 0) * 100)} | FCP=${a["first-contentful-paint"]?.displayValue} LCP=${a["largest-contentful-paint"]?.displayValue} TBT=${a["total-blocking-time"]?.displayValue} CLS=${a["cumulative-layout-shift"]?.displayValue} SI=${a["speed-index"]?.displayValue}`
  );
}
