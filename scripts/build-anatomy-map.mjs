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

  const alpha = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return 0;
    return rgba[(y * w + x) * 4 + 3];
  };
  const lum = (x, y) => {
    const idx = (y * w + x) * 4;
    return (0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2]) / 255;
  };
  const sat = (x, y) => {
    const idx = (y * w + x) * 4;
    const r = rgba[idx] / 255;
    const g = rgba[idx + 1] / 255;
    const b = rgba[idx + 2] / 255;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    if (mx === 0) return 0;
    return (mx - mn) / mx;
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
      hb: [220, 60, 560, 440],
      nk: [500, 360, 440],
      ca: [500, 860, 480],
      dir: 0,
      tc: [128, 128, 128],
    };
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const bCenterX = minX + bw / 2;

  // Eye & facial dipole feature energy map (strongly distinguishes true sclera/pupil/iris eyes from armor/spots/wings)
  const eyeEnergy = new Float32Array(w * h);
  for (let y = minY + 2; y < maxY - 1; y++) {
    for (let x = minX + 2; x < maxX - 1; x++) {
      if (alpha(x, y) < 120) continue;
      if (
        alpha(x - 2, y) < 100 ||
        alpha(x + 2, y) < 100 ||
        alpha(x, y - 2) < 100 ||
        alpha(x, y + 2) < 100
      ) {
        continue;
      }

      const cLum = lum(x, y);
      const dx = Math.abs(cLum - lum(x - 1, y)) + Math.abs(cLum - lum(x + 1, y));
      const dy = Math.abs(cLum - lum(x, y - 1)) + Math.abs(cLum - lum(x, y + 1));
      const grad = dx + dy;

      let brightCount = 0;
      let pupilCount = 0;
      let hasVividIris = sat(x, y) > 0.62 && cLum > 0.35;

      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          const nx = x + ox;
          const ny = y + oy;
          if (alpha(nx, ny) < 120) continue;
          const nl = lum(nx, ny);
          if (nl > 0.80) brightCount++;
          if (nl < 0.20) pupilCount++;
          if (sat(nx, ny) > 0.66 && nl > 0.36) hasVividIris = true;
        }
      }

      // True anime eyes are COMPACT bright/dark pairs (1..12 bright px next to 1..14 dark px); broad cream bellies saturate > 12 bright px
      const hasCompactEye = brightCount >= 1 && brightCount <= 12 && pupilCount >= 1 && pupilCount <= 14;
      const eyeDipole =
        hasCompactEye
          ? 4.0
          : pupilCount >= 1 && pupilCount <= 14 && hasVividIris
            ? 2.4
            : cLum < 0.18 && grad > 0.24
              ? 1.1
              : 0.2;
      eyeEnergy[y * w + x] = grad * eyeDipole;
    }
  }

  let sx0 = minX;
  let sx1 = maxX;
  let sy0 = minY;
  let sy1 = minY + Math.round(bh * 0.56);

  // Detect truly spherical round bodies shaped like Gengar/Voltorb (even if labeled upright in PokeAPI)
  const midRowSpan = contiguousNeckSpan(Math.round(minY + bh * 0.38), Math.round(bCenterX))?.span ?? 0;
  const isSphericalBody = shape === "upright" && bw / Math.max(1, bh) > 0.78 && midRowSpan > bw * 0.56;

  if (shape === "quadruped" || shape === "armor") {
    sx0 = minX + Math.round(bw * 0.04);
    sx1 = maxX - Math.round(bw * 0.04);
    sy0 = minY;
    sy1 = minY + Math.round(bh * 0.64);
  } else if (shape === "squiggle" || shape === "fish") {
    sx0 = minX + Math.round(bw * 0.04);
    sx1 = maxX - Math.round(bw * 0.04);
    sy0 = minY;
    sy1 = minY + Math.round(bh * (shape === "squiggle" ? 0.44 : 0.64));
  } else if (shape === "wings" || shape === "bug-wings") {
    sx0 = minX + Math.round(bw * 0.20);
    sx1 = maxX - Math.round(bw * 0.20);
    sy0 = minY + Math.round(bh * 0.02);
    sy1 = minY + Math.round(bh * 0.52);
  } else if (shape === "ball" || shape === "blob" || shape === "heads" || shape === "tentacles" || isSphericalBody) {
    sx0 = minX + Math.round(bw * 0.08);
    sx1 = maxX - Math.round(bw * 0.08);
    sy0 = minY + Math.round(bh * 0.08);
    sy1 = minY + Math.round(bh * 0.74);
  } else if (shape === "humanoid") {
    // Allow asymmetric low faces (Tinkaton) while keeping outstretched arm tips bounded
    sx0 = minX + Math.round(bw * 0.14);
    sx1 = maxX - Math.round(bw * 0.14);
    sy0 = minY;
    sy1 = minY + Math.round(bh * 0.78);
  } else {
    // upright (Charizard, Garchomp, Tyranitar, Dragonite, Lucario, Mewtwo, Koraidon): heads always sit in upper 38% central zone!
    sx0 = minX + Math.round(bw * 0.22);
    sx1 = maxX - Math.round(bw * 0.22);
    sy0 = minY;
    sy1 = minY + Math.round(bh * 0.38);
  }

  // Use a focused facial patch (r = 4..8px) so slender dragon/dino heads jutting into empty sky (Charizard, Tyranitar, Gyarados) are NEVER disqualified by density!
  const patchR = clamp(Math.round(Math.min(bw, bh) * 0.075), 4, 8);
  let bestScore = -1;
  let fcx = Math.round(bCenterX);
  let fcy = Math.round(minY + bh * 0.28);

  for (let cy = sy0 + 3; cy <= sy1; cy += 2) {
    for (let cx = sx0 + 3; cx <= sx1 - 3; cx += 2) {
      if (alpha(cx, cy) < 80) continue;

      let sumEye = 0;
      let opCount = 0;
      let strongDipoles = 0;
      for (let dy = -patchR; dy <= patchR; dy++) {
        const yy = cy + dy;
        if (yy < minY || yy > maxY) continue;
        for (let dx = -patchR; dx <= patchR; dx++) {
          const xx = cx + dx;
          if (xx < minX || xx > maxX) continue;
          if (alpha(xx, yy) > 80) {
            opCount++;
            const ev = eyeEnergy[yy * w + xx];
            sumEye += ev;
            if (ev > 0.75) strongDipoles++;
          }
        }
      }

      const area = (2 * patchR + 1) * (2 * patchR + 1);
      const density = opCount / area;
      // Only require enough solid pixels to avoid stray antennae tips (16% instead of 30%)
      if (density < 0.16) continue;

      const heightRatio = clamp(1 - (cy - minY) / Math.max(1, bh), 0, 1);
      const distCenterNorm = Math.abs(cx - bCenterX) / Math.max(1, bw * 0.5);

      let spatialPrior = 1.0;
      let heightWeight = 0.65;
      if (shape === "squiggle") {
        spatialPrior = 0.35 + 1.55 * Math.pow(heightRatio, 2.2);
        heightWeight = 1.25;
      } else if (shape === "quadruped" || shape === "armor") {
        // Quadruped faces sit anywhere in y=12%..56% without rewarding forehead ear tips above eyes
        const topEarPenalty = heightRatio > 0.86 ? 0.72 : 1.0;
        spatialPrior = topEarPenalty * (0.92 + 0.08 * (1 - distCenterNorm * 0.25));
        heightWeight = 0.25;
      } else if (shape === "ball" || shape === "blob" || shape === "heads" || isSphericalBody) {
        spatialPrior = 1 - Math.abs(cy - (minY + bh * 0.44)) / Math.max(1, bh) * 0.45 - distCenterNorm * 0.25;
        heightWeight = 0.20;
      } else if (shape === "wings" || shape === "bug-wings") {
        spatialPrior = (1 - distCenterNorm * 0.45) * (0.65 + 0.7 * heightRatio);
        heightWeight = 0.85;
      } else if (shape === "humanoid") {
        const localWidth = contiguousNeckSpan(cy, cx)?.span ?? bw * 0.5;
        const clampedWidth = Math.max(localWidth, bw * 0.22);
        const compactHeadPrior = 1 / (0.76 + 0.55 * Math.min(1, clampedWidth / Math.max(1, bw)));
        spatialPrior = (1 - Math.pow(distCenterNorm, 1.4) * 0.35) * compactHeadPrior;
        heightWeight = 0.42;
      } else {
        const crownBoost = heightRatio > 0.68 ? 1.32 : 1.0;
        const localWidth = contiguousNeckSpan(cy, cx)?.span ?? bw * 0.5;
        const clampedWidth = Math.max(localWidth, bw * 0.18);
        const compactHeadPrior = 1 / (0.74 + 0.55 * Math.min(1, clampedWidth / Math.max(1, bw)));
        spatialPrior = (1 - distCenterNorm * 0.44) * crownBoost * compactHeadPrior;
        heightWeight = 0.90;
      }

      // Normalize slightly toward concentrated eye-pair dipoles so sharp small heads beat broad textured chests/wings/hammers
      const meanEye = sumEye / Math.max(12, Math.pow(opCount, 0.55));
      const score =
        (meanEye * 2.2 + strongDipoles * 0.35) *
        (0.60 + heightWeight * heightRatio) *
        Math.max(0.25, spatialPrior);

      if (score > bestScore) {
        bestScore = score;
        fcx = cx;
        fcy = cy;
      }
    }
  }

  const relCenter = (fcx - bCenterX) / Math.max(1, bw);
  const dir = relCenter < -0.07 ? -1 : relCenter > 0.07 ? 1 : 0;

  // Measure ONLY contiguous horizontal opaque run passing near fcx so outstretched wings/hands/tails never widen neck search!
  function contiguousNeckSpan(y, approxX) {
    let seed = -1;
    for (let d = 0; d <= 10; d++) {
      if (approxX + d <= maxX && alpha(approxX + d, y) > 40) {
        seed = approxX + d;
        break;
      }
      if (approxX - d >= minX && alpha(approxX - d, y) > 40) {
        seed = approxX - d;
        break;
      }
    }
    if (seed < 0) return null;
    let lx = seed;
    while (lx > minX && alpha(lx - 1, y) > 40) lx--;
    let rx = seed;
    while (rx < maxX && alpha(rx + 1, y) > 40) rx++;
    return { lx, rx, span: rx - lx + 1, mid: Math.round((lx + rx) / 2) };
  }

  const isWholeFace = shape === "ball" || shape === "blob" || shape === "heads" || isSphericalBody;
  let neckY = isWholeFace
    ? clamp(Math.round(minY + bh * 0.80), fcy + 8, maxY - 2)
    : clamp(fcy + Math.round(bh * 0.14), minY + Math.round(bh * 0.18), maxY - 3);
  let neckX = fcx;

  if (!isWholeFace) {
    // Walk down from fcy + 0.04*bh to locate neck constriction BEFORE shoulders flare wide
    const bandStart = clamp(fcy + Math.max(4, Math.round(bh * 0.05)), minY + 4, maxY - 4);
    const bandMaxSpan = shape === "squiggle" ? Math.round(bh * 0.21) : Math.round(bh * 0.28);
    const bandEnd = clamp(fcy + bandMaxSpan, bandStart + 3, maxY - 3);
    let minSpan = Infinity;
    let curX = fcx;
    let widenedCount = 0;

    for (let y = bandStart; y <= bandEnd; y++) {
      const run = contiguousNeckSpan(y, curX);
      if (!run || run.span < 4) continue;
      // Follow curving dragon necks gently
      curX = Math.round(curX * 0.65 + run.mid * 0.35);

      const headBaselineSpan = contiguousNeckSpan(clamp(fcy, minY, maxY), fcx)?.span ?? run.span;
      // Don't mistake eyebrows/eye-level for neck: neck must sit below fcy + 0.07*bh OR narrow below face width
      if (run.span < minSpan) {
        minSpan = run.span;
        neckY = y;
        neckX = run.mid;
        widenedCount = 0;
      } else if (minSpan < Infinity && run.span > Math.max(minSpan * 1.55, headBaselineSpan * 1.12)) {
        // Reached broad shoulder/chest/wing shelf — stop immediately so neck doesn't slide down to waist!
        widenedCount++;
        if (widenedCount >= 3 && y > bandStart + Math.round(bh * 0.06)) break;
      }
    }

    // For stubby/round/cheeky faces (Pikachu, Bulbasaur, Eevee), don't cut right through cheeks/mouth unless there is a genuinely narrow neck
    const faceBaselineW = contiguousNeckSpan(clamp(fcy, minY, maxY), fcx)?.span ?? bw * 0.35;
    const hasNarrowNeck = minSpan < faceBaselineW * 0.72;
    const minCutBelowFace = clamp(fcy + Math.round(bh * (hasNarrowNeck ? 0.09 : 0.22)), bandStart, maxY - 2);
    const maxQuadrupedNeck = shape === "quadruped" ? Math.round(minY + bh * 0.64) : maxY - 2;
    if (neckY < minCutBelowFace) {
      neckY = Math.min(maxQuadrupedNeck, minCutBelowFace);
      const runAtMinCut = contiguousNeckSpan(neckY, neckX);
      if (runAtMinCut) neckX = runAtMinCut.mid;
    } else if (neckY > maxQuadrupedNeck) {
      neckY = maxQuadrupedNeck;
    }

    // Center Body's neck socket on the actual solid torso stem just below the cut (crucial for long-snouted dragon/serpents like Rayquaza)
    if (shape === "squiggle") {
      const probeY = clamp(neckY + Math.max(4, Math.round(bh * 0.065)), minY, maxY);
      const scanLeft = clamp(fcx - Math.round(bw * 0.26), minX, maxX);
      const scanRight = clamp(fcx + Math.round(bw * 0.26), minX, maxX);
      let bestTrunk = null;
      let runStart = -1;
      for (let sx = scanLeft; sx <= scanRight; sx++) {
        if (alpha(sx, probeY) > 40) {
          if (runStart < 0) runStart = sx;
        } else if (runStart >= 0) {
          const span = sx - runStart;
          if (!bestTrunk || span > bestTrunk.span) {
            bestTrunk = { span, mid: Math.round((runStart + sx - 1) / 2) };
          }
          runStart = -1;
        }
      }
      if (runStart >= 0) {
        const span = scanRight - runStart + 1;
        if (!bestTrunk || span > bestTrunk.span) {
          bestTrunk = { span, mid: Math.round((runStart + scanRight) / 2) };
        }
      }
      if (bestTrunk && bestTrunk.span >= 6) {
        neckX = Math.round(neckX * 0.20 + bestTrunk.mid * 0.80);
      }
    } else {
      const shoulderRun = contiguousNeckSpan(clamp(neckY + Math.max(2, Math.round(bh * 0.035)), minY, maxY), neckX);
      if (shoulderRun && shoulderRun.span >= 4) {
        neckX = Math.round(neckX * 0.25 + shoulderRun.mid * 0.75);
      }
    }
  }

  // Neck-gated BFS flood fill from (fcx, fcy)
  const visited = new Uint8Array(w * h);
  const headMask = new Uint8Array(w * h);
  const queue = [];

  let seedX = fcx;
  let seedY = fcy;
  if (alpha(seedX, seedY) <= 32) {
    outer: for (let r = 1; r <= 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (alpha(fcx + dx, fcy + dy) > 32) {
            seedX = fcx + dx;
            seedY = fcy + dy;
            break outer;
          }
        }
      }
    }
  }

  const maxHeadRadiusX = isWholeFace ? Math.round(bw * 0.50) : shape === "quadruped" ? Math.round(bw * 0.45) : Math.round(bw * 0.38);
  const maxHeadRadiusY = isWholeFace ? Math.round(bh * 0.60) : Math.round(bh * 0.42);
  const neckRunAtCut = contiguousNeckSpan(neckY, neckX);
  const neckStemHalfW = clamp(
    neckRunAtCut ? Math.round(neckRunAtCut.span * 0.56) : Math.round(bw * 0.22),
    7,
    Math.round(bw * 0.32)
  );

  if (alpha(seedX, seedY) > 32) {
    const si = seedY * w + seedX;
    visited[si] = 1;
    headMask[si] = 1;
    queue.push(seedX, seedY);
  }

  let qi = 0;
  let hx0 = seedX;
  let hy0 = seedY;
  let hx1 = seedX;
  let hy1 = seedY;

  while (qi < queue.length) {
    const cx = queue[qi++];
    const cy = queue[qi++];

    if (cx < hx0) hx0 = cx;
    if (cx > hx1) hx1 = cx;
    if (cy < hy0) hy0 = cy;
    if (cy > hy1) hy1 = cy;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
      const ni = ny * w + nx;
      if (visited[ni] || alpha(nx, ny) <= 32) continue;
      const horizLimit = ny > fcy + Math.max(4, Math.round(bh * 0.06)) && !isWholeFace
        ? Math.max(neckStemHalfW * 1.9, Math.round(bw * 0.24))
        : shape === "quadruped" && ny <= fcy + Math.max(4, Math.round(bh * 0.06))
          ? Math.round(bw * 0.62)
          : maxHeadRadiusX;
      if (Math.abs(nx - fcx) > horizLimit) continue;
      if (fcy - ny > maxHeadRadiusY) continue;

      const horizOff = Math.abs(nx - neckX) / neckStemHalfW;
      const cutLineAtX = isWholeFace
        ? maxY
        : neckY + 2 - Math.max(0, horizOff - 0.9) * Math.round(bh * 0.08);
      if (ny > cutLineAtX) continue;

      visited[ni] = 1;
      headMask[ni] = 1;
      queue.push(nx, ny);
    }
  }

  // Only capture disconnected antennae/horns strictly above face and near head horizontally (not sideways outstretched hands/wings)
  const antX0 = clamp(hx0 - 4, Math.round(fcx - maxHeadRadiusX * 0.9), maxX);
  const antX1 = clamp(hx1 + 4, minX, Math.round(fcx + maxHeadRadiusX * 0.9));
  const antY0 = clamp(fcy - maxHeadRadiusY, minY, hy0);
  const antY1 = clamp(fcy, minY, neckY);
  for (let y = antY0; y <= antY1; y++) {
    for (let x = antX0; x <= antX1; x++) {
      if (alpha(x, y) > 40 && Math.abs(x - fcx) <= maxHeadRadiusX * 0.9) {
        if (y < fcy - 4 || headMask[y * w + x]) {
          if (x < hx0) hx0 = x;
          if (x > hx1) hx1 = x;
          if (y < hy0) hy0 = y;
          if (y > hy1) hy1 = y;
        }
      }
    }
  }

  // Ensure lower chin/mouth pixels up to neckY stay included inside hb
  if (!isWholeFace && hy1 < neckY - 2) {
    hy1 = neckY - 1;
  }

  if (hx1 - hx0 < 16) {
    hx0 = clamp(fcx - Math.round(bw * 0.22), minX, maxX - 16);
    hx1 = clamp(fcx + Math.round(bw * 0.22), hx0 + 16, maxX);
  }
  if (hy1 - hy0 < 16) {
    hy0 = clamp(fcy - Math.round(bh * 0.22), minY, maxY - 16);
    hy1 = clamp(fcy + Math.round(bh * 0.18), hy0 + 16, maxY);
  }

  const headW = Math.max(16, hx1 - hx0 + 1);
  const headH = Math.max(16, hy1 - hy0 + 1);

  let jawMinX = fcx;
  let jawMaxX = fcx;
  const jawBandTop = clamp(fcy - 2, hy0, hy1);
  const jawBandBot = clamp(hy1, jawBandTop, hy1);
  let jawSumX = 0;
  let jawCount = 0;
  for (let y = jawBandTop; y <= jawBandBot; y++) {
    for (let x = Math.max(hx0, fcx - Math.round(bw * 0.24)); x <= Math.min(hx1, fcx + Math.round(bw * 0.24)); x++) {
      if (alpha(x, y) > 40 && (headMask[y * w + x] || Math.abs(x - fcx) < neckStemHalfW)) {
        if (x < jawMinX) jawMinX = x;
        if (x > jawMaxX) jawMaxX = x;
        jawSumX += x;
        jawCount++;
      }
    }
  }
  const jawCenterX = jawCount > 0 ? jawSumX / jawCount : fcx;
  const jawWidth = clamp(jawMaxX - jawMinX + 1, 14, headW);

  const chinOffsetXInHb = clamp(Math.round(((jawCenterX - hx0) / headW) * 1000), 150, 850);
  const chinOffsetYInHb = clamp(Math.round(((neckY - hy0) / headH) * 1000), 620, 960);
  const jawSpanPermille = clamp(Math.round((jawWidth / Math.max(bw, bh)) * 1000), 180, 620);
  const rawScale = clamp(Math.round((jawWidth / Math.max(bw, bh)) * 1.18 * 1000), 260, 560);

  const rSamples = [];
  const gSamples = [];
  const bSamples = [];
  const ty0 = clamp(neckY + 2, minY, maxY);
  const ty1 = clamp(neckY + Math.round(bh * 0.24), ty0, maxY);
  const tx0 = clamp(neckX - Math.round(bw * 0.18), minX, maxX);
  const tx1 = clamp(neckX + Math.round(bw * 0.18), minX, maxX);

  for (let y = ty0; y <= ty1; y++) {
    for (let x = tx0; x <= tx1; x++) {
      const idx = (y * w + x) * 4;
      if (rgba[idx + 3] < 160) continue;
      const l = lum(x, y);
      if (l < 0.15 || l > 0.93) continue;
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
    nk: [toP(neckX, w), toP(neckY, h), rawScale],
    ca: [chinOffsetXInHb, chinOffsetYInHb, jawSpanPermille],
    dir,
    tc,
  };
}

async function main() {
  const sharp = loadSharp();
  fs.mkdirSync(CACHE_DIR, { recursive: true });

  const speciesList = JSON.parse(fs.readFileSync(SPECIES_PATH, "utf8"));
  const hasCachedShapes = speciesList.every((s) => Boolean(s.shape));
  const shapeMap = hasCachedShapes ? null : await fetchShapes();
  console.log(hasCachedShapes ? "Using cached anatomical shapes for all 1,025 Pokémon." : `Fetched ${shapeMap.size} Pokémon anatomical shapes from GraphQL.`);

  const BATCH = 32;
  for (let i = 0; i < speciesList.length; i += BATCH) {
    const slice = speciesList.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async (sp) => {
        const shape = sp.shape || shapeMap?.get(sp.id) || "upright";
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
        sp.ca = metrics.ca;
        sp.dir = metrics.dir;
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

  for (const sid of [1, 6, 25, 94, 130, 149, 150, 197, 248, 282, 384, 445, 448, 658, 778, 887, 888, 959, 1007, 1008]) {
    const s = speciesList[sid - 1];
    console.log(
      `  #${String(s.id).padStart(4, "0")} ${s.name.padEnd(12, " ")} | ${s.shape.padEnd(10, " ")} | dir=${String(s.dir).padStart(2)} | hb=${JSON.stringify(s.hb)} | nk=${JSON.stringify(s.nk)} | ca=${JSON.stringify(s.ca)}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
