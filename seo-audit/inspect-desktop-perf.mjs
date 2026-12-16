import fs from "node:fs";
import path from "node:path";

const lhr = JSON.parse(fs.readFileSync(path.resolve("seo-audit/baseline-home-desktop.json"), "utf8"));
const a = lhr.audits;
console.log("BOOTUP:", JSON.stringify(a["bootup-time"]?.details?.items?.slice(0, 6), null, 2));
console.log("MAINTHREAD:", JSON.stringify(a["mainthread-work-breakdown"]?.details?.items?.slice(0, 8), null, 2));
console.log("RENDER-BLOCKING:", JSON.stringify(a["render-blocking-insight"]?.details, null, 2));
console.log("FONT:", JSON.stringify(a["font-display-insight"]?.details, null, 2));
