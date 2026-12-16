import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const SPECIES_PATH = path.resolve(process.cwd(), "src", "lib", "fusion-species.json");
const CACHE_DIR = path.join(os.tmpdir(), "poke-art-cache");
const GRAPHQL_ENDPOINT = "https://graphql.pokeapi.co/v1beta2";
const ANALYZE_SIZE = 128;

function loadSharp() {
  const candidates = [
    path.join(os.tmpdir(), "sharp-worker", "node_modules", "sharp"),
    path.resolve(process.cwd(), "node_modules", "sharp"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return require(c);
  }
  throw new Error("sharp not found. Install in %TEMP%\\sharp-worker.");
}

async function fetchShapes() {
  const query = `{
    pokemon(where: {id: {_lte: 1025}}, order_by: {id: asc}) {
      id
      pokemonspecy {
        pokemonshape { name }
      }
    }
  }`;
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = await res.json();
  const map = new Map();
  for (const row of json?.data?.pokemon || []) {
    map.set(Number(row.id), row?.pokemonspecy?.pokemonshape?.name || "upright");
  }
  return map;
}

async function ensureArtworkBuffer(id) {
  const cached = path.join(CACHE_DIR, `${id}.png`);
  if (fs.existsSync(cached)) {
    return fs.readFileSync(cached);
  }
  const url = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Artwork #${id} HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(cached, buf);
  return buf;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function analyzeSpritePixels(rgba, w, h, shape) {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  const alpha = (x, y) => rgba[(y * w + x) * 4 + 3];
  const lum = (x, y) => {
    const idx = (y * w + x) * 4;
    return (0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2]) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alpha(x, y) > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return {
      hb: [250, 80, 500, 400],
      nk: [500, 320, 420],
      tc: [128, 128, 128],
    };
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const bCenterX = minX + bw / 2;

  // Compute per-pixel interior contrast / facial feature energy map
  const energy = new Float32Array(w * h);
  for (let y = minY + 1; y < maxY; y++) {
    for (let x = minX + 1; x < maxX; x++) {
      if (alpha(x, y) < 80) continue;
      // Only interior pixels (skip outer silhouette outline which is uniform edge)
      if (alpha(x - 1, y) < 80 || alpha(x + 1, y) < 80 || alpha(x, y - 1) < 80 || alpha(x, y + 1) < 80) {
        continue;
      }
      const cLum = lum(x, y);
      const dx = Math.abs(cLum - lum(x - 1, y)) + Math.abs(cLum - lum(x + 1, y));
      const dy = Math.abs(cLum - lum(x, y - 1)) + Math.abs(cLum - lum(x, y + 1));
      const contrast = dx + dy;
      const eyeBonus = cLum < 0.22 && contrast > 0.15 ? 1.8 : 1.0;
      energy[y * w + x] = contrast * eyeBonus;
    }
  }

  // Shape-guided cranial search box
  let sx0 = minX;
  let sx1 = maxX;
  let sy0 = minY;
  let sy1 = minY + Math.round(bh * 0.5);

  if (shape === "quadruped" || shape === "armor") {
    sx0 = minX;
    sx1 = minX + Math.round(bw * 0.62);
    sy0 = minY;
    sy1 = minY + Math.round(bh * 0.56);
  } else if (shape === "squiggle" || shape === "fish") {
    sx0 = minX;
    sx1 = minX + Math.round(bw * 0.72);
    sy0 = minY;
    sy1 = minY + Math.round(bh * 0.55);
  } else if (shape === "wings" || shape === "bug-wings") {
    sx0 = minX + Math.round(bw * 0.22);
    sx1 = maxX - Math.round(bw * 0.22);
    sy0 = minY + Math.round(bh * 0.04);
    sy1 = minY + Math.round(bh * 0.56);
  } else if (shape === "ball" || shape === "blob" || shape === "heads" || shape === "tentacles") {
    sx0 = minX + Math.round(bw * 0.1);
    sx1 = maxX - Math.round(bw * 0.1);
    sy0 = minY + Math.round(bh * 0.06);
    sy1 = minY + Math.round(bh * 0.68);
  } else {
    // upright, humanoid, arms, legs
    sx0 = minX + Math.round(bw * 0.16);
    sx1 = maxX - Math.round(bw * 0.16);
    sy0 = minY;
    sy1 = minY + Math.round(bh * 0.48);
  }

  // Sliding patch (radius r=7 -> 15x15) to find densest cranial feature cluster inside search zone
  const patchR = Math.max(5, Math.round(Math.min(bw, bh) * 0.11));
  let bestScore = -1;
  let fcx = Math.round((sx0 + sx1) / 2);
  let fcy = Math.round((sy0 + sy1) / 2);

  for (let cy = sy0 + 4; cy <= sy1 - 2; cy += 2) {
    for (let cx = sx0 + 4; cx <= sx1 - 4; cx += 2) {
      if (alpha(cx, cy) < 80) continue;
      let sumEnergy = 0;
      let opCount = 0;
      for (let dy = -patchR; dy <= patchR; dy++) {
        const yy = cy + dy;
        if (yy < minY || yy > maxY) continue;
        for (let dx = -patchR; dx <= patchR; dx++) {
          const xx = cx + dx;
          if (xx < minX || xx > maxX) continue;
          if (alpha(xx, yy) > 80) {
            opCount++;
            sumEnergy += energy[yy * w + xx];
          }
        }
      }

      const density = opCount / ((2 * patchR + 1) * (2 * patchR + 1));
      if (density < 0.35) continue;

      // Height prior prefers upper head over lower chest, spine prior gently helps upright shapes
      const heightRatio = 1 - (cy - minY) / Math.max(1, bh);
      const centerBonus =
        shape === "upright" || shape === "humanoid" || shape === "wings"
          ? 1 - Math.abs(cx - bCenterX) / Math.max(1, bw) * 0.4
          : shape === "quadruped" || shape === "armor"
            ? 1 - ((cx - minX) / Math.max(1, bw)) * 0.35
            : 1.0;

      const score =
        (sumEnergy * 1.4 + opCount * 0.12) *
        (0.5 + 0.9 * Math.pow(heightRatio, 1.35)) *
        centerBonus;
      if (score > bestScore) {
        bestScore = score;
        fcx = cx;
        fcy = cy;
      }
    }
  }

  // Determine head bounding box around cranial focus (fcx, fcy), capped against wide wings/shells
  const maxHeadHalfW =
    shape === "ball" || shape === "blob"
      ? Math.round(bw * 0.34)
      : Math.round(bw * 0.28);
  const headHalfHUp = Math.round(bh * 0.25);
  const headHalfHDown = Math.round(bh * 0.19);

  // Locate neck pinch row slightly below fcy
  let neckY = clamp(fcy + Math.round(bh * 0.14), minY + Math.round(bh * 0.16), minY + Math.round(bh * 0.56));
  let minSpineWidth = Infinity;
  const bandStart = clamp(fcy + 2, minY, maxY - 2);
  const bandEnd = clamp(fcy + Math.round(bh * 0.24), bandStart + 2, maxY - 2);
  for (let y = bandStart; y <= bandEnd; y++) {
    let rowW = 0;
    for (let x = Math.max(minX, fcx - maxHeadHalfW); x <= Math.min(maxX, fcx + maxHeadHalfW); x++) {
      if (alpha(x, y) > 40) rowW++;
    }
    if (rowW > 4 && rowW < minSpineWidth) {
      minSpineWidth = rowW;
      neckY = y;
    }
  }

  // Tight horizontal & vertical scan inside head neighborhood around (fcx, fcy..neckY)
  const scanY0 = Math.max(minY, fcy - headHalfHUp);
  const scanY1 = Math.min(maxY, neckY + 2);
  const scanX0 = Math.max(minX, fcx - maxHeadHalfW);
  const scanX1 = Math.min(maxX, fcx + maxHeadHalfW);

  let hx0 = scanX1;
  let hy0 = scanY1;
  let hx1 = scanX0;
  let hy1 = scanY0;
  for (let y = scanY0; y <= scanY1; y++) {
    for (let x = scanX0; x <= scanX1; x++) {
      if (alpha(x, y) > 40) {
        if (x < hx0) hx0 = x;
        if (x > hx1) hx1 = x;
        if (y < hy0) hy0 = y;
        if (y > hy1) hy1 = y;
      }
    }
  }

  if (hx1 <= hx0 || hy1 <= hy0) {
    hx0 = clamp(fcx - 20, 0, w - 40);
    hx1 = hx0 + 40;
    hy0 = clamp(minY, 0, h - 40);
    hy1 = hy0 + 40;
  }

  const headW = Math.max(16, hx1 - hx0 + 1);
  const headH = Math.max(16, hy1 - hy0 + 1);

  // Proportional head scale relative to whole body bounding box (normalized permille 280..560)
  const rawScale = Math.round(clamp(Math.max(headW, headH) / Math.max(bw, bh) * 1.12, 0.30, 0.56) * 1000);

  // Sample median torso fill RGB just below neckY for seamless neck inpainting
  const rSamples = [];
  const gSamples = [];
  const bSamples = [];
  const ty0 = clamp(neckY + 2, minY, maxY);
  const ty1 = clamp(neckY + Math.round(bh * 0.24), ty0, maxY);
  const tx0 = clamp(fcx - Math.round(bw * 0.2), minX, maxX);
  const tx1 = clamp(fcx + Math.round(bw * 0.2), minX, maxX);

  for (let y = ty0; y <= ty1; y++) {
    for (let x = tx0; x <= tx1; x++) {
      const idx = (y * w + x) * 4;
      if (rgba[idx + 3] < 160) continue;
      const l = lum(x, y);
      if (l < 0.14 || l > 0.94) continue;
      rSamples.push(rgba[idx]);
      gSamples.push(rgba[idx + 1]);
      bSamples.push(rgba[idx + 2]);
    }
  }

  let tc = [120, 130, 150];
  if (rSamples.length >= 5) {
    rSamples.sort((a, b) => a - b);
    gSamples.sort((a, b) => a - b);
    bSamples.sort((a, b) => a - b);
    const mid = Math.floor(rSamples.length / 2);
    tc = [rSamples[mid], gSamples[mid], bSamples[mid]];
  }

  const toP = (val, dim) => clamp(Math.round((val / dim) * 1000), 0, 1000);
  return {
    hb: [toP(hx0, w), toP(hy0, h), toP(headW, w), toP(headH, h)],
    nk: [toP((hx0 + hx1) / 2, w), toP(neckY, h), rawScale],
    tc,
  };
}

async function main() {
  const sharp = loadSharp();
  fs.mkdirSync(CACHE_DIR, { recursive: true });

  const speciesList = JSON.parse(fs.readFileSync(SPECIES_PATH, "utf8"));
  const shapeMap = await fetchShapes();
  console.log(`Fetched ${shapeMap.size} Pokémon anatomical shapes from GraphQL.`);

  const BATCH = 24;
  for (let i = 0; i < speciesList.length; i += BATCH) {
    const slice = speciesList.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async (sp) => {
        const shape = shapeMap.get(sp.id) || "upright";
        const buf = await ensureArtworkBuffer(sp.id);
        const { data } = await sharp(buf)
          .resize(ANALYZE_SIZE, ANALYZE_SIZE, {
            fit: "contain",
            background: { r: 0, g: 0, b: 0, alpha: 0 },
          })
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });

        const metrics = analyzeSpritePixels(data, ANALYZE_SIZE, ANALYZE_SIZE, shape);
        sp.shape = shape;
        sp.hb = metrics.hb;
        sp.nk = metrics.nk;
        sp.tc = metrics.tc;
      })
    );
    if ((i + BATCH) % 240 === 0 || i + BATCH >= speciesList.length) {
      console.log(`Analyzed ${Math.min(i + BATCH, speciesList.length)}/${speciesList.length} Pokémon...`);
    }
  }

  fs.writeFileSync(SPECIES_PATH, JSON.stringify(speciesList), "utf8");
  const stat = fs.statSync(SPECIES_PATH);
  console.log(`Updated ${SPECIES_PATH} (${(stat.size / 1024).toFixed(1)} KB)`);

  for (const sid of [6, 25, 94, 197, 384, 448, 658, 887, 888, 1007, 1008, 1024, 1025]) {
    const s = speciesList[sid - 1];
    console.log(
      `  #${String(s.id).padStart(4, "0")} ${s.name.padEnd(12, " ")} | ${s.shape.padEnd(10, " ")} | hb=${JSON.stringify(s.hb)} | nk=${JSON.stringify(s.nk)} | tc=${JSON.stringify(s.tc)}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
