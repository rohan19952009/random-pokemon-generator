import fs from "node:fs";
import path from "node:path";

const rows = JSON.parse(fs.readFileSync(path.resolve("seo-audit/baseline-crawl.json"), "utf8"));
for (const r of rows) {
  const p = r.url.replace("https://randompokemongenerator.info", "") || "/";
  console.log(
    `${p.padEnd(32)} | canon=${r.canonOk ? "OK " : "BAD"} | tLen=${String(r.titleLen).padStart(3)} | dLen=${String(r.descLen).padStart(3)} | h1=${r.h1Count} | ld=${r.jsonLdCount} | kb=${Math.round(r.htmlBytes / 1024)}`
  );
  if (
    r.titleLen > 68 ||
    r.descLen > 165 ||
    r.descLen < 100 ||
    r.title.includes("898") ||
    r.desc.includes("898") ||
    !r.canonOk
  ) {
    console.log(`   TITLE: ${r.title}`);
    console.log(`   DESC : ${r.desc}`);
  }
}

console.log("\n=== PSI CHECKS ===");
for (const [label, url, strategy] of [
  ["home-desktop", "https://randompokemongenerator.info/", "desktop"],
  ["home-mobile", "https://randompokemongenerator.info/", "mobile"],
  ["fusion-mobile", "https://randompokemongenerator.info/tools/fusion-generator", "mobile"],
]) {
  try {
    const api = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
      url
    )}&strategy=${strategy}&category=performance&category=accessibility&category=best-practices&category=seo`;
    const res = await fetch(api);
    const data = await res.json();
    if (data.error) {
      console.log(label, "PSI_ERR:", data.error.message);
    } else {
      const cats = data.lighthouseResult?.categories || {};
      const audits = data.lighthouseResult?.audits || {};
      const perf = Math.round((cats.performance?.score || 0) * 100);
      const a11y = Math.round((cats.accessibility?.score || 0) * 100);
      const bp = Math.round((cats["best-practices"]?.score || 0) * 100);
      const seo = Math.round((cats.seo?.score || 0) * 100);
      const lcp = audits["largest-contentful-paint"]?.displayValue;
      const fcp = audits["first-contentful-paint"]?.displayValue;
      const tbt = audits["total-blocking-time"]?.displayValue;
      const cls = audits["cumulative-layout-shift"]?.displayValue;
      const si = audits["speed-index"]?.displayValue;
      console.log(
        `${label}: Perf=${perf} A11y=${a11y} BP=${bp} SEO=${seo} | FCP=${fcp} LCP=${lcp} TBT=${tbt} CLS=${cls} SI=${si}`
      );
      fs.writeFileSync(
        path.resolve(`seo-audit/baseline-psi-${label}.json`),
        JSON.stringify(data.lighthouseResult, null, 2)
      );
    }
  } catch (e) {
    console.log(label, "FETCH_ERR:", e.message);
  }
}
