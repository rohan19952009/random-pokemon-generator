import fs from "node:fs";
import path from "node:path";

const css = fs.readFileSync(path.resolve("src/app/globals.css"), "utf8");
const matches = [...css.matchAll(/\.bg-type-(\w+)\s*\{\s*background-color:\s*(#[0-9a-fA-F]{6})/g)];

function lum(hex) {
  const n = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(1 + i, 3 + i), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2];
}

function contrastWhite(hex) {
  return (1.05 / (lum(hex) + 0.05)).toFixed(2);
}

for (const [, name, hex] of matches) {
  const cr = Number(contrastWhite(hex));
  console.log(`${name.padEnd(10)} ${hex} -> contrast=${cr}:1 ${cr >= 4.5 ? "PASS AA" : "FAIL AA"}`);
}
