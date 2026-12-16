import fs from "node:fs";
import path from "node:path";

const lhr = JSON.parse(fs.readFileSync(path.resolve("seo-audit/baseline-home-mobile.json"), "utf8"));
const a = lhr.audits;
console.log("MOBILE MAINTHREAD:", JSON.stringify(a["mainthread-work-breakdown"]?.details?.items?.slice(0, 8), null, 2));
console.log("MOBILE BOOTUP:", JSON.stringify(a["bootup-time"]?.details?.items?.slice(0, 6), null, 2));
console.log("MOBILE LONGTASKS:", JSON.stringify(a["long-tasks"]?.details?.items?.slice(0, 5), null, 2));
console.log("ROBOTS AUDIT:", JSON.stringify(a["robots-txt"], null, 2));
