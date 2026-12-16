import fs from "node:fs";
import path from "node:path";

const lhr = JSON.parse(fs.readFileSync(path.resolve("seo-audit/baseline-home-desktop.json"), "utf8"));
const a = lhr.audits;
console.log("BF-CACHE:", JSON.stringify(a["bf-cache"]?.details, null, 2));
console.log("UNUSED-JS:", JSON.stringify(a["unused-javascript"]?.details?.items?.slice(0, 5), null, 2));
console.log("LCP-ELEMENT:", JSON.stringify(a["largest-contentful-paint-element"]?.details?.items?.[0], null, 2));
console.log("LCP-BREAKDOWN:", JSON.stringify(a["lcp-breakdown-insight"]?.details, null, 2));
