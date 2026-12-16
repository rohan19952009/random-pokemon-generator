import fs from "node:fs";
import path from "node:path";

const lhFiles = [
  "seo-audit/baseline-home-desktop.json",
  "seo-audit/baseline-home-mobile.json",
  "seo-audit/baseline-fusion-mobile.json",
];

for (const f of lhFiles) {
  const full = path.resolve(f);
  if (!fs.existsSync(full)) {
    console.log("MISSING:", f);
    continue;
  }
  const lhr = JSON.parse(fs.readFileSync(full, "utf8"));
  const cats = lhr.categories || {};
  const a = lhr.audits || {};
  const perf = Math.round((cats.performance?.score || 0) * 100);
  const a11y = Math.round((cats.accessibility?.score || 0) * 100);
  const bp = Math.round((cats["best-practices"]?.score || 0) * 100);
  const seo = Math.round((cats.seo?.score || 0) * 100);
  console.log(
    `${f} -> Perf=${perf} A11y=${a11y} BP=${bp} SEO=${seo} | FCP=${a["first-contentful-paint"]?.displayValue} LCP=${a["largest-contentful-paint"]?.displayValue} TBT=${a["total-blocking-time"]?.displayValue} CLS=${a["cumulative-layout-shift"]?.displayValue} SI=${a["speed-index"]?.displayValue}`
  );
  const opps = Object.values(a)
    .filter((x) => x.score !== null && x.score < 0.9 && (x.details?.overallSavingsMs > 0 || x.details?.overallSavingsBytes > 0 || x.score === 0))
    .slice(0, 10)
    .map((x) => `   - ${x.id} (score=${x.score}): ${x.displayValue || x.title}`);
  opps.forEach((o) => console.log(o));
}

const species = JSON.parse(fs.readFileSync(path.resolve("src/lib/fusion-species.json"), "utf8"));
const special = species.filter((s) => !/^[A-Za-z-]+$/.test(s.name));
console.log("\nSPECIAL CHAR SPECIES:", special.map((s) => `${s.id}:${s.name}`).join(", "));
