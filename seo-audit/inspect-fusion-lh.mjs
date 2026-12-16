import fs from "node:fs";
import path from "node:path";

const lhr = JSON.parse(fs.readFileSync(path.resolve("seo-audit/baseline-fusion-mobile.json"), "utf8"));
const a = lhr.audits;
console.log("FUSION MAINTHREAD:", JSON.stringify(a["mainthread-work-breakdown"]?.details?.items?.slice(0, 8), null, 2));
console.log("FUSION BOOTUP:", JSON.stringify(a["bootup-time"]?.details?.items?.slice(0, 6), null, 2));
console.log("FUSION UNUSED JS:", JSON.stringify(a["unused-javascript"]?.details?.items?.slice(0, 5), null, 2));
console.log("FUSION DOM SIZE:", JSON.stringify(a["dom-size-insight"]?.details, null, 2));
