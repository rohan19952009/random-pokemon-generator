import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const OUT_DIR = path.resolve(process.cwd(), "public", "sprites");

function loadSharp() {
  const candidates = [
    path.join(os.tmpdir(), "sharp-worker", "node_modules", "sharp"),
    path.resolve(process.cwd(), "node_modules", "sharp"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return require(candidate);
    }
  }
  throw new Error(
    `sharp not found in ${candidates.join(" or ")}. Install with: npm --prefix "%TEMP%\\sharp-worker" install --no-save sharp`
  );
}

async function main() {
  const sharp = loadSharp();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (let id = 1; id <= 8; id++) {
    const out1x = path.join(OUT_DIR, `starter-${id}-1x.webp`);
    const out2x = path.join(OUT_DIR, `starter-${id}.webp`);
    const url = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch artwork #${id}: HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());

    await sharp(buf)
      .resize(144, 144, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 78, effort: 6 })
      .toFile(out1x);

    await sharp(buf)
      .resize(288, 288, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 78, effort: 6 })
      .toFile(out2x);

    const s1 = fs.statSync(out1x);
    const s2 = fs.statSync(out2x);
    console.log(
      `Generated starter-${id}: 1x=${(s1.size / 1024).toFixed(1)} KB | 2x=${(s2.size / 1024).toFixed(1)} KB`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
