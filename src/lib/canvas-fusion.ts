import {
  type AnatomyAdjustments,
  type FusionSpecies,
  TYPE_COLORS,
  fuseSpeciesName,
  fuseTripleName,
  getOfficialArtworkUrl,
  getPixelSpriteUrl,
} from "./fusion-engine";

export type SynthMode = "anime" | "pixel" | "palette" | "hybrid";

export const DEFAULT_ANATOMY_ADJUST: AnatomyAdjustments = {
  hx: 0,
  hy: 0,
  hs: 100,
  flipHead: false,
  invertPalette: false,
};

const OUTPUT_SIZE = 288;
const ANIME_WORK_SIZE = 256;
const PIXEL_COMPOSITION_SIZE = 128;
const PIXEL_WORK_SIZE = 96;
const MAX_CACHE_ENTRIES = 120;
const synthCache = new Map<string, string>();

interface RgbCluster {
  r: number;
  g: number;
  b: number;
  lum: number;
}

interface PixelBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function getCache(key: string): string | undefined {
  const hit = synthCache.get(key);
  if (hit) {
    synthCache.delete(key);
    synthCache.set(key, hit);
  }
  return hit;
}

function setCache(key: string, value: string): void {
  if (synthCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = synthCache.keys().next().value;
    if (oldest) synthCache.delete(oldest);
  }
  synthCache.set(key, value);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function rgbToHsl(r255: number, g255: number, b255: number): [number, number, number] {
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hueToRgb(p, q, h + 1 / 3) * 255),
    Math.round(hueToRgb(p, q, h) * 255),
    Math.round(hueToRgb(p, q, h - 1 / 3) * 255),
  ];
}

function loadCorsImage(url: string, timeoutMs = 8000): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img.naturalWidth > 0 ? img : null);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

async function loadArtwork(nationalId: number, preferPixel: boolean): Promise<HTMLImageElement | null> {
  if (preferPixel) {
    const px = await loadCorsImage(getPixelSpriteUrl(nationalId));
    if (px) return px;
  }
  const art = await loadCorsImage(getOfficialArtworkUrl(nationalId));
  if (art) return art;
  return loadCorsImage(getPixelSpriteUrl(nationalId));
}

function imageToCanvas(img: HTMLImageElement, size: number, smooth: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(img, 0, 0, size, size);
  return canvas;
}

function computeOpaqueBox(canvas: HTMLCanvasElement): PixelBox {
  const ctx = canvas.getContext("2d");
  const fallback: PixelBox = { x: 0, y: 0, w: canvas.width, h: canvas.height };
  if (!ctx) return fallback;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return fallback;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/**
 * Deterministic 6-cluster perceptual K-Means palette extractor.
 * Excludes black outlines and bright sclera whites so eye highlights stay untouched.
 */
function extractPerceptualPalette(
  canvas: HTMLCanvasElement,
  fallbackType: string,
  k = 6
): RgbCluster[] {
  const [fr, fg, fb] = hexToRgb(TYPE_COLORS[fallbackType] ?? "#00f2ff");
  const fallbackRamp: RgbCluster[] = [0.48, 0.68, 0.88, 1.04, 1.18, 1.32].map((mul) => {
    const r = Math.min(246, Math.round(fr * mul));
    const g = Math.min(246, Math.round(fg * mul));
    const b = Math.min(246, Math.round(fb * mul));
    return { r, g, b, lum: relativeLuminance(r, g, b) };
  });

  const ctx = canvas.getContext("2d");
  if (!ctx) return fallbackRamp;

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const samples: Array<[number, number, number]> = [];
  const stride = canvas.width <= 128 ? 4 : 8;

  for (let i = 0; i < data.length; i += stride) {
    if (data[i + 3] < 140) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [, s, l] = rgbToHsl(r, g, b);
    if (l < 0.14 || (l > 0.92 && s < 0.16)) continue;
    samples.push([r, g, b]);
  }

  if (samples.length < k) return fallbackRamp;

  const sorted = [...samples].sort(
    (a, b) => relativeLuminance(a[0], a[1], a[2]) - relativeLuminance(b[0], b[1], b[2])
  );
  const centroids: Array<[number, number, number]> = Array.from({ length: k }, (_, idx) => {
    const pick = Math.min(sorted.length - 1, Math.floor(((idx + 0.5) / k) * sorted.length));
    return [...sorted[pick]] as [number, number, number];
  });

  const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
  for (let iter = 0; iter < 7; iter++) {
    for (let c = 0; c < k; c++) {
      sums[c][0] = 0;
      sums[c][1] = 0;
      sums[c][2] = 0;
      sums[c][3] = 0;
    }
    for (const [r, g, b] of sorted) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const dr = r - centroids[c][0];
        const dg = g - centroids[c][1];
        const db = b - centroids[c][2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c;
        }
      }
      sums[bestIdx][0] += r;
      sums[bestIdx][1] += g;
      sums[bestIdx][2] += b;
      sums[bestIdx][3] += 1;
    }
    for (let c = 0; c < k; c++) {
      if (sums[c][3] > 0) {
        centroids[c][0] = Math.round(sums[c][0] / sums[c][3]);
        centroids[c][1] = Math.round(sums[c][1] / sums[c][3]);
        centroids[c][2] = Math.round(sums[c][2] / sums[c][3]);
      }
    }
  }

  return centroids
    .map(([r, g, b]) => ({ r, g, b, lum: relativeLuminance(r, g, b) }))
    .sort((a, b) => a.lum - b.lum);
}

/**
 * Smooth Gaussian RBF soft-weighted palette transfer.
 * Eliminates Voronoi boundary speckles and preserves smooth anime cel gradients cleanly.
 */
function mapColorSmoothRbf(
  r: number,
  g: number,
  b: number,
  l: number,
  srcPalette: RgbCluster[],
  dstPalette: RgbCluster[],
  strength = 0.94
): [number, number, number] {
  const twoSigmaSq = 2 * 44 * 44;
  let totalW = 0;
  let srcLumSum = 0;
  let dstR = 0;
  let dstG = 0;
  let dstB = 0;

  for (let c = 0; c < srcPalette.length; c++) {
    const sc = srcPalette[c];
    const dc = dstPalette[Math.min(dstPalette.length - 1, c)];
    const dr = r - sc.r;
    const dg = g - sc.g;
    const db = b - sc.b;
    const distSq = dr * dr + dg * dg + db * db;
    const w = Math.exp(-distSq / twoSigmaSq) + 1e-4;
    totalW += w;
    srcLumSum += w * sc.lum;
    dstR += w * dc.r;
    dstG += w * dc.g;
    dstB += w * dc.b;
  }

  const invW = 1 / Math.max(1e-5, totalW);
  const meanSrcLum = srcLumSum * invW;
  const meanDstR = dstR * invW;
  const meanDstG = dstG * invW;
  const meanDstB = dstB * invW;

  const lumRatio = clamp(l / Math.max(0.14, meanSrcLum), 0.62, 1.38);
  const tr = clamp(meanDstR * (0.36 + 0.64 * lumRatio), 14, 248);
  const tg = clamp(meanDstG * (0.36 + 0.64 * lumRatio), 14, 248);
  const tb = clamp(meanDstB * (0.36 + 0.64 * lumRatio), 14, 248);

  return [
    Math.round(r * (1 - strength) + tr * strength),
    Math.round(g * (1 - strength) + tg * strength),
    Math.round(b * (1 - strength) + tb * strength),
  ];
}

function recolorCanvasSmooth(
  srcCanvas: HTMLCanvasElement,
  dstPalette: RgbCluster[],
  srcPalette: RgbCluster[],
  strength = 0.94
): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = srcCanvas.width;
  copy.height = srcCanvas.height;
  const ctx = copy.getContext("2d");
  if (!ctx) return copy;

  ctx.drawImage(srcCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, copy.width, copy.height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [, s, l] = rgbToHsl(r, g, b);
    // Keep crisp ink outlines and pure eye sclera speculars intact
    if (l < 0.14 || (l > 0.91 && s < 0.16)) continue;

    const [nr, ng, nb] = mapColorSmoothRbf(r, g, b, l, srcPalette, dstPalette, strength);
    d[i] = nr;
    d[i + 1] = ng;
    d[i + 2] = nb;
  }

  ctx.putImageData(imgData, 0, 0);
  return copy;
}

function recolorSingleRgb(
  rgb: [number, number, number],
  srcPalette: RgbCluster[],
  dstPalette: RgbCluster[]
): [number, number, number] {
  const l = relativeLuminance(rgb[0], rgb[1], rgb[2]);
  if (l < 0.14 || l > 0.91) return rgb;
  return mapColorSmoothRbf(rgb[0], rgb[1], rgb[2], l, srcPalette, dstPalette, 0.94);
}

function applyHueShiftCanvas(canvas: HTMLCanvasElement, hueDeg: number): void {
  if (hueDeg === 0) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const shift = (((hueDeg % 360) + 360) % 360) / 360;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) continue;
    const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
    if (l < 0.14 || s < 0.08 || (l > 0.91 && s < 0.15)) continue;
    const [nr, ng, nb] = hslToRgb((h + shift) % 1, Math.min(0.95, s * 1.08), l);
    d[i] = nr;
    d[i + 1] = ng;
    d[i + 2] = nb;
  }
  ctx.putImageData(imgData, 0, 0);
}

function resolveRawHeadBox(species: FusionSpecies, workSize: number, rawOpaque: PixelBox): PixelBox {
  if (species.hb && species.hb.length === 4) {
    const [px, py, pw, ph] = species.hb;
    const x = clamp(Math.round((px / 1000) * workSize), 0, workSize - 16);
    const y = clamp(Math.round((py / 1000) * workSize), 0, workSize - 16);
    const w = clamp(Math.round((pw / 1000) * workSize), 16, workSize - x);
    const h = clamp(Math.round((ph / 1000) * workSize), 16, workSize - y);
    return { x, y, w, h };
  }
  return {
    x: Math.max(0, Math.round(rawOpaque.x + rawOpaque.w * 0.18)),
    y: rawOpaque.y,
    w: Math.max(16, Math.round(rawOpaque.w * 0.64)),
    h: Math.max(16, Math.round(rawOpaque.h * 0.44)),
  };
}

/**
 * Decapitates Body's original head cleanly above its curved neck cut,
 * prunes ANY floating severed cranial shards via 4-connected BFS topology,
 * and extrudes local torso texture upward into the neck collar bridge so
 * zero outline cracks or flat monochrome blobs poke out beneath Head's chin.
 */
function decapitateAndHealBody(
  bodyCanvas: HTMLCanvasElement,
  bodyOpaque: PixelBox,
  bodyHeadBox: PixelBox,
  neckX: number,
  neckY: number,
  collarFallbackRgb: [number, number, number]
): void {
  const ctx = bodyCanvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = bodyCanvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  // 1. Delete Body cranium inside a generous U-cut capsule extending up above ears/horns
  const padX = Math.max(8, bodyHeadBox.w * 0.16);
  const padTop = Math.max(12, bodyHeadBox.h * 0.28);
  const eraseX0 = clamp(Math.floor(bodyHeadBox.x - padX), 0, width - 1);
  const eraseX1 = clamp(Math.ceil(bodyHeadBox.x + bodyHeadBox.w + padX), 0, width - 1);
  const eraseY0 = clamp(Math.floor(bodyHeadBox.y - padTop), 0, height - 1);

  const neckRadiusX = Math.max(10, bodyHeadBox.w * 0.56);
  const cutBaseY = neckY + Math.max(3, bodyHeadBox.h * 0.06);

  for (let y = eraseY0; y <= clamp(Math.ceil(cutBaseY + 6), 0, height - 1); y++) {
    for (let x = eraseX0; x <= eraseX1; x++) {
      const idx = (y * width + x) * 4;
      if (d[idx + 3] < 10) continue;
      const hxNorm = Math.abs(x - neckX) / neckRadiusX;
      // Gentle U-cut clears sharp upper collar horns without exposing concave corners
      const curveCutY = cutBaseY - Math.pow(hxNorm, 2.2) * Math.max(2, bodyHeadBox.h * 0.09);
      if (y <= curveCutY) {
        d[idx + 3] = 0;
      } else if (y < curveCutY + 3 && hxNorm <= 0.95) {
        const edgeRatio = clamp((y - curveCutY) / 3, 0, 1);
        d[idx + 3] = Math.round(d[idx + 3] * edgeRatio);
      }
    }
  }

  // 2. Topological Connected-Component Orphan Pruning:
  // Any detached fragment floating in upper body/head zone that does NOT connect to main lower torso gets removed!
  const visited = new Uint8Array(width * height);
  const components: Array<{
    pixels: number[];
    area: number;
    maxY: number;
    minY: number;
    cy: number;
  }> = [];
  const queue = new Int32Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const start = y * width + x;
      if (visited[start] || d[start * 4 + 3] <= 20) continue;

      let headQ = 0;
      let tailQ = 0;
      queue[tailQ++] = start;
      visited[start] = 1;
      const pixels: number[] = [];
      let sumY = 0;
      let compMinY = y;
      let compMaxY = y;

      while (headQ < tailQ) {
        const cur = queue[headQ++];
        pixels.push(cur);
        const cx = cur % width;
        const cy = (cur - cx) / width;
        sumY += cy;
        if (cy < compMinY) compMinY = cy;
        if (cy > compMaxY) compMaxY = cy;

        if (cx + 1 < width && !visited[cur + 1] && d[(cur + 1) * 4 + 3] > 20) {
          visited[cur + 1] = 1;
          queue[tailQ++] = cur + 1;
        }
        if (cx - 1 >= 0 && !visited[cur - 1] && d[(cur - 1) * 4 + 3] > 20) {
          visited[cur - 1] = 1;
          queue[tailQ++] = cur - 1;
        }
        if (cy + 1 < height && !visited[cur + width] && d[(cur + width) * 4 + 3] > 20) {
          visited[cur + width] = 1;
          queue[tailQ++] = cur + width;
        }
        if (cy - 1 >= 0 && !visited[cur - width] && d[(cur - width) * 4 + 3] > 20) {
          visited[cur - width] = 1;
          queue[tailQ++] = cur - width;
        }
      }

      components.push({
        pixels,
        area: pixels.length,
        maxY: compMaxY,
        minY: compMinY,
        cy: sumY / pixels.length,
      });
    }
  }

  if (components.length > 1) {
    // Identify main lower torso component (largest area touching lower half of opaque box)
    const lowerMidY = bodyOpaque.y + bodyOpaque.h * 0.45;
    let mainComp = components[0];
    let bestScore = -1;
    for (const comp of components) {
      const lowerBias = comp.maxY >= lowerMidY ? 2.2 : 0.4;
      const score = comp.area * lowerBias;
      if (score > bestScore) {
        bestScore = score;
        mainComp = comp;
      }
    }

    const pruneBottomLimit = neckY + bodyOpaque.h * 0.16;
    for (const comp of components) {
      if (comp === mainComp) continue;
      // Delete detached horns, crests, feathers, ear tips, and floating scraps near/above shoulder line
      const isFloatingShard =
        comp.maxY <= pruneBottomLimit ||
        (comp.area < mainComp.area * 0.10 && comp.cy < bodyOpaque.y + bodyOpaque.h * 0.56);
      if (isFloatingShard) {
        for (const p of comp.pixels) {
          d[p * 4 + 3] = 0;
        }
      }
    }
  }

  // 3. Texture-Extruded Collar Bridge & Internal Neck-Line Cleanup:
  // Softly heal dark outline cuts right at neckY by sampling local chest/shoulder fill below the cut
  const collarRX = Math.max(8, bodyHeadBox.w * 0.30);
  const collarRY = Math.max(6, bodyHeadBox.h * 0.18);
  const cX0 = clamp(Math.floor(neckX - collarRX), 0, width - 1);
  const cX1 = clamp(Math.ceil(neckX + collarRX), 0, width - 1);
  const cY0 = clamp(Math.floor(neckY - collarRY * 0.35), 0, height - 1);
  const cY1 = clamp(Math.ceil(neckY + collarRY * 1.1), 0, height - 1);

  for (let y = cY0; y <= cY1; y++) {
    for (let x = cX0; x <= cX1; x++) {
      const idx = (y * width + x) * 4;
      if (d[idx + 3] < 24) continue;
      const dx = (x - neckX) / collarRX;
      const dy = (y - neckY) / collarRY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 1.0) continue;

      // Sample nearest non-outline torso pixel slightly below along same column
      let texR = collarFallbackRgb[0];
      let texG = collarFallbackRgb[1];
      let texB = collarFallbackRgb[2];
      for (let sy = y + 3; sy <= Math.min(height - 1, y + 18); sy++) {
        const sIdx = (sy * width + x) * 4;
        if (d[sIdx + 3] < 180) continue;
        const lum = relativeLuminance(d[sIdx], d[sIdx + 1], d[sIdx + 2]);
        if (lum >= 0.18 && lum <= 0.92) {
          texR = d[sIdx];
          texG = d[sIdx + 1];
          texB = d[sIdx + 2];
          break;
        }
      }

      const curLum = relativeLuminance(d[idx], d[idx + 1], d[idx + 2]);
      // Strongly erase internal dark neck-cut stroke right in front of the chin seam
      const strokeBoost = curLum < 0.24 ? 0.92 : clamp(1 - dist, 0, 1) * 0.72;
      const blendR = texR * 0.82 + collarFallbackRgb[0] * 0.18;
      const blendG = texG * 0.82 + collarFallbackRgb[1] * 0.18;
      const blendB = texB * 0.82 + collarFallbackRgb[2] * 0.18;

      d[idx] = Math.round(d[idx] * (1 - strokeBoost) + blendR * strokeBoost);
      d[idx + 1] = Math.round(d[idx + 1] * (1 - strokeBoost) + blendG * strokeBoost);
      d[idx + 2] = Math.round(d[idx + 2] * (1 - strokeBoost) + blendB * strokeBoost);
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

interface ExtractedHeadResult {
  stamp: HTMLCanvasElement;
  chinX: number; // local X inside stamp
  chinY: number; // local Y inside stamp (bottom neck seam)
  jawW: number; // local jaw width
}

/**
 * Extracts Head's full unclipped connected cranium (preserving 100% of tall ears,
 * horns, plumes, and snouts) using a neck-gated BFS cut + bottom-only chin feather.
 */
function buildConnectedHeadStamp(
  headCanvas: HTMLCanvasElement,
  species: FusionSpecies,
  workSize: number,
  headOpaque: PixelBox,
  flipHorizontal: boolean,
  crispPixel: boolean
): ExtractedHeadResult {
  const rawBox = resolveRawHeadBox(species, workSize, headOpaque);
  // Generous crop padding around rawBox guarantees tall/swept-back ears & horns never hit crop boundaries
  const padX = Math.max(14, Math.round(rawBox.w * 0.24));
  const padTop = Math.max(6, Math.round(rawBox.h * 0.14));
  const padBot = Math.max(6, Math.round(rawBox.h * 0.10));

  const cropX = clamp(rawBox.x - padX, 0, workSize - 16);
  const cropY = clamp(rawBox.y - padTop, 0, workSize - 16);
  const cropX1 = clamp(rawBox.x + rawBox.w + padX, cropX + 16, workSize);
  const cropY1 = clamp(rawBox.y + rawBox.h + padBot, cropY + 16, workSize);
  const sw = cropX1 - cropX;
  const sh = cropY1 - cropY;

  const stamp = document.createElement("canvas");
  stamp.width = sw;
  stamp.height = sh;
  const ctx = stamp.getContext("2d");
  if (!ctx) {
    return { stamp, chinX: sw / 2, chinY: sh * 0.9, jawW: sw * 0.6 };
  }

  ctx.imageSmoothingEnabled = !crispPixel;
  ctx.save();
  if (flipHorizontal) {
    ctx.translate(sw, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(headCanvas, cropX, cropY, sw, sh, 0, 0, sw, sh);
  ctx.restore();

  // Compute chin anchor inside stamp coordinates
  const rawChinXRatio = species.ca ? species.ca[0] / 1000 : 0.5;
  const rawChinYRatio = species.ca ? species.ca[1] / 1000 : 0.9;
  const localRawX = rawBox.x - cropX + rawBox.w * rawChinXRatio;
  const chinX = flipHorizontal ? sw - localRawX : localRawX;
  const chinY = clamp(rawBox.y - cropY + rawBox.h * rawChinYRatio, sh * 0.52, sh - 2);
  const rawJawRatio = species.ca ? species.ca[2] / 1000 : 0.42;
  const jawW = clamp(
    Math.max(headOpaque.w, headOpaque.h) * rawJawRatio,
    sw * 0.35,
    sw * 0.92
  );

  // Cleanly isolate head via U-curved chin mask (zero upper ear/horn vignette fade!)
  const imgData = ctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;

  // Neck-gated BFS inside stamp from face interior above chin so trailing collar/arms drop off cleanly
  const seedX = clamp(Math.round(chinX), 0, sw - 1);
  const seedY = clamp(Math.round(chinY * 0.56), 0, sh - 1);
  let actualSeed = seedY * sw + seedX;
  if (d[actualSeed * 4 + 3] <= 24) {
    outer: for (let r = 1; r <= Math.max(sw, sh) * 0.4; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const tx = seedX + dx;
          const ty = seedY + dy;
          if (tx >= 0 && tx < sw && ty >= 0 && ty < sh && d[(ty * sw + tx) * 4 + 3] > 24) {
            actualSeed = ty * sw + tx;
            break outer;
          }
        }
      }
    }
  }

  // Steeper U-curve neck stem & true-neck-cut-only feathering (preserves crisp outer chin/mouth outline + eliminates stray boundary specks)
  const visited = new Uint8Array(sw * sh);
  const keepMask = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  const stemHalfW = Math.max(8, jawW * 0.52);
  let hasKeepPixels = false;

  // Record per-pixel distance below neck cut so ONLY genuinely sliced neck flesh (not open air under Pikachu's cheeks!) feathers cleanly
  const isNeckCutColumn = new Uint8Array(sw);

  if (d[actualSeed * 4 + 3] > 24) {
    visited[actualSeed] = 1;
    keepMask[actualSeed] = 1;
    hasKeepPixels = true;
    let qh = 0;
    let qt = 0;
    queue[qt++] = actualSeed;

    while (qh < qt) {
      const cur = queue[qh++];
      const cx = cur % sw;
      const cy = (cur - cx) / sw;

      const horizOff = Math.abs(cx - chinX) / stemHalfW;
      // Smooth rounded U-chin arch across the entire jaw (eliminates flat horizontal cheek bases while protecting ears)
      const curveLift = clamp(Math.pow(horizOff, 1.75) * (sh * 0.09), 0, sh * 0.11);
      const cutLineAtX = chinY + (crispPixel ? 2 : 6) - curveLift;

      const neighbors = [
        cx + 1 < sw ? cur + 1 : -1,
        cx - 1 >= 0 ? cur - 1 : -1,
        cy + 1 < sh ? cur + sw : -1,
        cy - 1 >= 0 ? cur - sw : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || visited[n] || d[n * 4 + 3] <= 20) continue;
        const ny = (n - (n % sw)) / sw;
        const nx = n % sw;
        if (ny > cutLineAtX) {
          isNeckCutColumn[nx] = 1;
          continue;
        }
        visited[n] = 1;
        keepMask[n] = 1;
        queue[qt++] = n;
      }
    }

    // Preserve ONLY upper detached antenna/horn wisps strictly centered above face (excludes wing/tail corners at borders)
    const upperLine = Math.round(chinY * 0.45);
    const antMinX = clamp(Math.round(chinX - jawW * 0.72), 2, sw - 2);
    const antMaxX = clamp(Math.round(chinX + jawW * 0.72), 2, sw - 2);
    for (let y = 2; y <= upperLine; y++) {
      for (let x = antMinX; x <= antMaxX; x++) {
        if (d[(y * sw + x) * 4 + 3] > 32) keepMask[y * sw + x] = 1;
      }
    }
  }

  // Preserve crisp chin/cheek outlines over empty background; only clean side-crop walls
  const featherBand = crispPixel ? 2 : clamp(Math.round(sh * 0.06), 4, 8);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const p = y * sw + x;
      const idx = p * 4;
      if (d[idx + 3] === 0) continue;
      if (hasKeepPixels && !keepMask[p]) {
        d[idx + 3] = 0;
        continue;
      }
      if (!crispPixel) {
        let alphaMul = 1;
        // Soften ONLY tight inner neck-stem core bottom (never wide cheeks over sky!)
        const coreRatio = Math.abs(x - chinX) / Math.max(6, jawW * 0.30);
        if (isNeckCutColumn[x] && coreRatio < 1.0 && y > chinY - featherBand * 0.4) {
          const edgeBlend = (1 - coreRatio) * clamp((y - (chinY - featherBand * 0.4)) / (featherBand * 1.2), 0, 1);
          alphaMul = Math.min(alphaMul, 1 - edgeBlend * 0.75);
        }
        // Soften rare wide side-crop contact ONLY below ear height and ONLY when flesh touches the stamp wall
        if (y > chinY * 0.65) {
          if (x < 5 && d[(y * sw) * 4 + 3] > 24) {
            alphaMul = Math.min(alphaMul, clamp(x / 5, 0, 1));
          }
          if (x > sw - 6 && d[(y * sw + (sw - 1)) * 4 + 3] > 24) {
            alphaMul = Math.min(alphaMul, clamp((sw - 1 - x) / 5, 0, 1));
          }
        }
        if (alphaMul < 1) {
          d[idx + 3] = Math.round(d[idx + 3] * alphaMul);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return { stamp, chinX, chinY, jawW };
}

/**
 * Pixel art post-processor: crisp binary alpha, morphological 1px neck pinhole
 * bridge closing, balanced color quantization, and hue-aware dark exterior outlines.
 */
function crispenPixelSprite(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const srcData = ctx.getImageData(0, 0, width, height);
  const s = srcData.data;

  // Threshold alpha cleanly
  for (let i = 0; i < s.length; i += 4) {
    if (s[i + 3] < 110) {
      s[i + 3] = 0;
    } else {
      s[i] = Math.min(255, Math.round(s[i] / 10) * 10);
      s[i + 1] = Math.min(255, Math.round(s[i + 1] / 10) * 10);
      s[i + 2] = Math.min(255, Math.round(s[i + 2] / 10) * 10);
      s[i + 3] = 255;
    }
  }

  // Morphological closing: seal isolated 1px transparent pinholes at neck seam
  const closed = new Uint8ClampedArray(s);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (s[idx + 3] > 0) continue;
      const dirs = [
        ((y - 1) * width + x) * 4,
        ((y + 1) * width + x) * 4,
        (y * width + (x - 1)) * 4,
        (y * width + (x + 1)) * 4,
      ];
      let opCount = 0;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      for (const nIdx of dirs) {
        if (s[nIdx + 3] > 0) {
          opCount++;
          rSum += s[nIdx];
          gSum += s[nIdx + 1];
          bSum += s[nIdx + 2];
        }
      }
      if (opCount >= 3) {
        closed[idx] = Math.round(rSum / opCount);
        closed[idx + 1] = Math.round(gSum / opCount);
        closed[idx + 2] = Math.round(bSum / opCount);
        closed[idx + 3] = 255;
      }
    }
  }

  const dstData = ctx.createImageData(width, height);
  const d = dstData.data;
  d.set(closed);

  // Hue-tinted dark pixel outline along exterior silhouette boundaries
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (closed[idx + 3] > 0) continue;
      const dirs = [
        ((y - 1) * width + x) * 4,
        ((y + 1) * width + x) * 4,
        (y * width + (x - 1)) * 4,
        (y * width + (x + 1)) * 4,
      ];
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let nCount = 0;
      for (const nIdx of dirs) {
        if (closed[nIdx + 3] > 0) {
          rSum += closed[nIdx];
          gSum += closed[nIdx + 1];
          bSum += closed[nIdx + 2];
          nCount++;
        }
      }
      if (nCount > 0) {
        d[idx] = Math.max(14, Math.round((rSum / nCount) * 0.24));
        d[idx + 1] = Math.max(16, Math.round((gSum / nCount) * 0.24));
        d[idx + 2] = Math.max(22, Math.round((bSum / nCount) * 0.26));
        d[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(dstData, 0, 0);
}

function drawTypeAura(
  ctx: CanvasRenderingContext2D,
  size: number,
  headType: string,
  bodyType: string
): void {
  const c1 = TYPE_COLORS[headType] ?? "#00f2ff";
  const c2 = TYPE_COLORS[bodyType] ?? c1;
  const center = size / 2;

  const grad = ctx.createRadialGradient(
    center * 0.86,
    center * 0.78,
    size * 0.04,
    center,
    center,
    size * 0.48
  );
  grad.addColorStop(0, `${c1}42`);
  grad.addColorStop(0.55, `${c2}22`);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
}

function drawResilientMonogram(
  head: FusionSpecies,
  body: FusionSpecies,
  core: FusionSpecies | null
): string {
  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  drawTypeAura(ctx, OUTPUT_SIZE, head.types[0], core?.types[0] ?? body.types[0]);
  ctx.strokeStyle = TYPE_COLORS[head.types[0]] ?? "#00f2ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 26px sans-serif";
  ctx.textAlign = "center";
  const title = core
    ? fuseTripleName(head.name, body.name, core.name)
    : fuseSpeciesName(head.name, body.name);
  ctx.fillText(title, OUTPUT_SIZE / 2, OUTPUT_SIZE / 2 + 8);
  return canvas.toDataURL("image/png");
}

function runAnatomicalComposition(
  targetCtx: CanvasRenderingContext2D,
  workSize: number,
  head: FusionSpecies,
  body: FusionSpecies,
  core: FusionSpecies | null,
  headCanvas: HTMLCanvasElement,
  bodyCanvas: HTMLCanvasElement,
  coreCanvas: HTMLCanvasElement | null,
  adjust: AnatomyAdjustments,
  crispPixel: boolean
): void {
  const headOpaque = computeOpaqueBox(headCanvas);
  const bodyOpaque = computeOpaqueBox(bodyCanvas);

  const headPalette = extractPerceptualPalette(headCanvas, head.types[0], 6);
  const bodyPalette = extractPerceptualPalette(bodyCanvas, body.types[0], 6);
  const corePalette = core && coreCanvas ? extractPerceptualPalette(coreCanvas, core.types[0], 6) : null;

  const baseTorsoRgb: [number, number, number] = body.tc ?? [128, 128, 128];

  let finalBody = bodyCanvas;
  let finalHead = headCanvas;
  let finalTorsoRgb = baseTorsoRgb;

  if (corePalette) {
    finalBody = recolorCanvasSmooth(bodyCanvas, corePalette, bodyPalette, 0.94);
    finalHead = recolorCanvasSmooth(headCanvas, corePalette, headPalette, 0.72);
    finalTorsoRgb = recolorSingleRgb(baseTorsoRgb, bodyPalette, corePalette);
  } else if (adjust.invertPalette) {
    finalHead = recolorCanvasSmooth(headCanvas, bodyPalette, headPalette, 0.94);
  } else {
    finalBody = recolorCanvasSmooth(bodyCanvas, headPalette, bodyPalette, 0.94);
    finalTorsoRgb = recolorSingleRgb(baseTorsoRgb, bodyPalette, headPalette);
  }

  const bodyHeadBox = resolveRawHeadBox(body, workSize, bodyOpaque);
  const neckNormX = body.nk ? body.nk[0] / 1000 : (bodyHeadBox.x + bodyHeadBox.w / 2) / workSize;
  const neckNormY = body.nk ? body.nk[1] / 1000 : (bodyHeadBox.y + bodyHeadBox.h * 0.92) / workSize;

  const neckX = neckNormX * workSize;
  const neckY = neckNormY * workSize;

  decapitateAndHealBody(finalBody, bodyOpaque, bodyHeadBox, neckX, neckY, finalTorsoRgb);

  const fitScale = 0.84;
  const dx = (workSize - workSize * fitScale) / 2;
  const dy = (workSize - workSize * fitScale) / 2;

  // Automatic facing alignment so left-facing heads mirror cleanly onto right-facing bodies (and vice-versa)
  const autoMirror = Boolean(head.dir && body.dir && head.dir !== body.dir);
  const effectiveFlip = adjust.flipHead ? !autoMirror : autoMirror;

  const extractedHead = buildConnectedHeadStamp(
    finalHead,
    head,
    workSize,
    headOpaque,
    effectiveFlip,
    crispPixel
  );

  // Proportional jaw-to-collar sizing (matches body's anatomical neck/collar span without inflating on wide wings/tails)
  const maxBodySpan = Math.max(bodyOpaque.w, bodyOpaque.h);
  const bodyCollarRef = body.ca
    ? maxBodySpan * (body.ca[2] / 1000) * 1.15
    : bodyHeadBox.w * 0.92;
  const bodyFallbackRef = maxBodySpan * (body.nk ? body.nk[2] / 1000 : 0.42) * 0.85;
  const desiredJawSpan = clamp(
    (bodyCollarRef * 0.62 + bodyFallbackRef * 0.38) * (adjust.hs / 100),
    workSize * 0.19,
    workSize * 0.46
  );

  let hScale = clamp(desiredJawSpan / Math.max(12, extractedHead.jawW), 0.32, 2.25);

  // Cap total stamp footprint so giant ears/horns stay balanced & inside frame
  const maxStampDim = workSize * 0.66 * (adjust.hs / 100);
  if (Math.max(extractedHead.stamp.width, extractedHead.stamp.height) * hScale > maxStampDim) {
    hScale = maxStampDim / Math.max(extractedHead.stamp.width, extractedHead.stamp.height);
  }

  const nudgeScale = workSize / OUTPUT_SIZE;
  const anchorX = dx + neckX * fitScale + adjust.hx * nudgeScale;
  const anchorY = dy + neckY * fitScale + adjust.hy * nudgeScale;

  // Shrink slightly if tall ears would otherwise hit top edge (keeps chin anchored solidly to neck socket!)
  const chinFromTop = extractedHead.chinY * hScale;
  const seatOverlap = clamp(extractedHead.stamp.height * hScale * 0.135, 6, 18);
  const targetChinY = anchorY + seatOverlap;
  if (targetChinY - chinFromTop < 3) {
    const headroomScale = Math.max(0.28, (targetChinY - 3) / Math.max(8, extractedHead.chinY));
    hScale = Math.min(hScale, headroomScale);
  }

  const hw = extractedHead.stamp.width * hScale;
  const hh = extractedHead.stamp.height * hScale;
  const chinDx = extractedHead.chinX * hScale;
  const chinDy = extractedHead.chinY * hScale;

  const hx = clamp(anchorX - chinDx, 2, workSize - hw - 2);
  const hy = clamp(anchorY + clamp(hh * 0.11, 5, 16) - chinDy, 2, workSize - hh - 2);

  // Composite Body into an isolated layer so under-chin contact shadow clips ONLY onto Body pixels (`source-atop`)!
  const bodyLayer = document.createElement("canvas");
  bodyLayer.width = workSize;
  bodyLayer.height = workSize;
  const bCtx = bodyLayer.getContext("2d");
  if (bCtx) {
    bCtx.imageSmoothingEnabled = !crispPixel;
    bCtx.drawImage(finalBody, 0, 0, workSize, workSize, dx, dy, workSize * fitScale, workSize * fitScale);

    if (!crispPixel) {
      bCtx.save();
      bCtx.globalCompositeOperation = "source-atop";
      const shadowGrad = bCtx.createRadialGradient(
        hx + chinDx,
        hy + chinDy,
        Math.max(4, hw * 0.12),
        hx + chinDx,
        hy + chinDy + 6,
        Math.max(16, jawMax(hw, extractedHead.jawW * hScale) * 0.72)
      );
      shadowGrad.addColorStop(0, "rgba(8, 12, 22, 0.34)");
      shadowGrad.addColorStop(0.6, "rgba(8, 12, 22, 0.14)");
      shadowGrad.addColorStop(1, "rgba(8, 12, 22, 0)");
      bCtx.fillStyle = shadowGrad;
      bCtx.fillRect(0, 0, workSize, workSize);
      bCtx.restore();
    }

    targetCtx.drawImage(bodyLayer, 0, 0);

    if (!crispPixel) {
      const headLayer = document.createElement("canvas");
      headLayer.width = workSize;
      headLayer.height = workSize;
      const hlCtx = headLayer.getContext("2d");
      if (hlCtx) {
        hlCtx.imageSmoothingEnabled = true;
        hlCtx.drawImage(extractedHead.stamp, hx, hy, hw, hh);
        const hImg = hlCtx.getImageData(0, 0, workSize, workSize);
        const bImg = bCtx.getImageData(0, 0, workSize, workSize);
        const hd = hImg.data;
        const bd = bImg.data;
        const y0 = clamp(Math.floor(hy + chinDy - 12), 1, workSize - 2);
        const y1 = clamp(Math.ceil(hy + hh), 1, workSize - 2);
        const x0 = clamp(Math.floor(hx), 1, workSize - 2);
        const x1 = clamp(Math.ceil(hx + hw), 1, workSize - 2);

        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const p = (y * workSize + x) * 4;
            if (hd[p + 3] < 120) continue;
            const belowAlpha = hd[((y + 1) * workSize + x) * 4 + 3];
            const below2Alpha = y + 2 < workSize ? hd[((y + 2) * workSize + x) * 4 + 3] : 0;
            // Only trace an anime chin outline where bottom-most cut Head pixels overhang transparent air (NOT over Body torso)
            if (belowAlpha < 48 || below2Alpha < 48) {
              const bodyUnderAlpha = bd[p + 3];
              const bodyBelowAlpha = bd[((y + 1) * workSize + x) * 4 + 3];
              if (bodyUnderAlpha < 70 && bodyBelowAlpha < 70) {
                const lum = relativeLuminance(hd[p], hd[p + 1], hd[p + 2]);
                if (lum > 0.24) {
                  hd[p] = Math.round(hd[p] * 0.30);
                  hd[p + 1] = Math.round(hd[p + 1] * 0.30);
                  hd[p + 2] = Math.round(hd[p + 2] * 0.32);
                }
              }
            }
          }
        }
        hlCtx.putImageData(hImg, 0, 0);
        targetCtx.drawImage(headLayer, 0, 0);
        return;
      }
    }
  } else {
    targetCtx.drawImage(finalBody, 0, 0, workSize, workSize, dx, dy, workSize * fitScale, workSize * fitScale);
  }

  targetCtx.save();
  targetCtx.imageSmoothingEnabled = !crispPixel;
  targetCtx.drawImage(extractedHead.stamp, hx, hy, hw, hh);
  targetCtx.restore();
}

function jawMax(hw: number, jawScaled: number): number {
  return Math.max(hw * 0.5, jawScaled);
}

export async function synthesizeFusionSprite(
  head: FusionSpecies,
  body: FusionSpecies,
  mode: SynthMode = "anime",
  core: FusionSpecies | null = null,
  shinyHue = 0,
  adjust: AnatomyAdjustments = DEFAULT_ANATOMY_ADJUST
): Promise<string> {
  const cacheKey = `v4:${head.id}:${body.id}:${core?.id ?? 0}:${mode}:${shinyHue}:${adjust.hx}:${adjust.hy}:${adjust.hs}:${adjust.flipHead ? 1 : 0}:${adjust.invertPalette ? 1 : 0}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const workSize = mode === "pixel" ? PIXEL_COMPOSITION_SIZE : ANIME_WORK_SIZE;

  const [headImg, bodyImg, coreImg] = await Promise.all([
    loadArtwork(head.id, false),
    loadArtwork(body.id, false),
    core ? loadArtwork(core.id, false) : Promise.resolve(null),
  ]);

  if (!headImg || !bodyImg) {
    return drawResilientMonogram(head, body, core);
  }

  const headCanvas = imageToCanvas(headImg, workSize, true);
  const bodyCanvas = imageToCanvas(bodyImg, workSize, true);
  const coreCanvas = coreImg ? imageToCanvas(coreImg, workSize, true) : null;

  const out = document.createElement("canvas");
  out.width = OUTPUT_SIZE;
  out.height = OUTPUT_SIZE;
  const outCtx = out.getContext("2d");
  if (!outCtx) return drawResilientMonogram(head, body, core);

  drawTypeAura(outCtx, OUTPUT_SIZE, head.types[0], core?.types[0] ?? body.types[1] ?? body.types[0]);

  if (mode === "pixel") {
    const hiComp = document.createElement("canvas");
    hiComp.width = PIXEL_COMPOSITION_SIZE;
    hiComp.height = PIXEL_COMPOSITION_SIZE;
    const hCtx = hiComp.getContext("2d");
    if (hCtx) {
      runAnatomicalComposition(
        hCtx,
        PIXEL_COMPOSITION_SIZE,
        head,
        body,
        core,
        headCanvas,
        bodyCanvas,
        coreCanvas,
        adjust,
        false
      );
      const workOut = document.createElement("canvas");
      workOut.width = PIXEL_WORK_SIZE;
      workOut.height = PIXEL_WORK_SIZE;
      const wCtx = workOut.getContext("2d");
      if (wCtx) {
        wCtx.imageSmoothingEnabled = true;
        wCtx.drawImage(hiComp, 0, 0, PIXEL_WORK_SIZE, PIXEL_WORK_SIZE);
        crispenPixelSprite(workOut);
        if (shinyHue !== 0) applyHueShiftCanvas(workOut, shinyHue);
        outCtx.imageSmoothingEnabled = false;
        outCtx.drawImage(workOut, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      }
    }
  } else if (mode === "palette") {
    const bodyOpaque = computeOpaqueBox(bodyCanvas);
    const bodyPalette = extractPerceptualPalette(bodyCanvas, body.types[0], 6);
    const headPalette = extractPerceptualPalette(headCanvas, head.types[0], 6);
    const donorPalette =
      core && coreCanvas ? extractPerceptualPalette(coreCanvas, core.types[0], 6) : headPalette;
    const recolored = recolorCanvasSmooth(bodyCanvas, donorPalette, bodyPalette, 0.95);

    const hdOut = document.createElement("canvas");
    hdOut.width = OUTPUT_SIZE;
    hdOut.height = OUTPUT_SIZE;
    const hCtx = hdOut.getContext("2d");
    if (hCtx) {
      const targetBox = OUTPUT_SIZE * 0.84;
      const scale = Math.min(targetBox / bodyOpaque.w, targetBox / bodyOpaque.h);
      const dw = bodyOpaque.w * scale;
      const dh = bodyOpaque.h * scale;
      hCtx.drawImage(
        recolored,
        bodyOpaque.x,
        bodyOpaque.y,
        bodyOpaque.w,
        bodyOpaque.h,
        (OUTPUT_SIZE - dw) / 2,
        (OUTPUT_SIZE - dh) / 2,
        dw,
        dh
      );
      if (shinyHue !== 0) applyHueShiftCanvas(hdOut, shinyHue);
      outCtx.drawImage(hdOut, 0, 0);
    }
  } else if (mode === "hybrid") {
    await new Promise((r) => setTimeout(r, 0));
    const bodyOpaque = computeOpaqueBox(bodyCanvas);
    const headOpaque = computeOpaqueBox(headCanvas);
    const bodyPalette = extractPerceptualPalette(bodyCanvas, body.types[0], 6);
    const headPalette = extractPerceptualPalette(headCanvas, head.types[0], 6);
    const donorPalette =
      core && coreCanvas ? extractPerceptualPalette(coreCanvas, core.types[0], 6) : headPalette;
    const recoloredBody = recolorCanvasSmooth(
      bodyCanvas,
      adjust.invertPalette ? bodyPalette : donorPalette,
      bodyPalette,
      0.92
    );
    const recoloredHead = adjust.invertPalette
      ? recolorCanvasSmooth(headCanvas, bodyPalette, headPalette, 0.92)
      : core && coreCanvas
        ? recolorCanvasSmooth(headCanvas, donorPalette, headPalette, 0.65)
        : headCanvas;

    const hdOut = document.createElement("canvas");
    hdOut.width = OUTPUT_SIZE;
    hdOut.height = OUTPUT_SIZE;
    const hCtx = hdOut.getContext("2d");
    if (hCtx) {
      const bScale = Math.min((OUTPUT_SIZE * 0.78) / bodyOpaque.w, (OUTPUT_SIZE * 0.78) / bodyOpaque.h);
      const bw = bodyOpaque.w * bScale;
      const bh = bodyOpaque.h * bScale;

      const rightLayer = document.createElement("canvas");
      rightLayer.width = OUTPUT_SIZE;
      rightLayer.height = OUTPUT_SIZE;
      const rCtx = rightLayer.getContext("2d");
      if (rCtx) {
        rCtx.drawImage(
          recoloredBody,
          bodyOpaque.x,
          bodyOpaque.y,
          bodyOpaque.w,
          bodyOpaque.h,
          OUTPUT_SIZE * 0.52 - bw / 2,
          OUTPUT_SIZE * 0.52 - bh / 2,
          bw,
          bh
        );
        rCtx.globalCompositeOperation = "destination-in";
        const rMask = rCtx.createLinearGradient(OUTPUT_SIZE * 0.44, 0, OUTPUT_SIZE * 0.56, OUTPUT_SIZE);
        rMask.addColorStop(0, "rgba(255,255,255,0)");
        rMask.addColorStop(0.45, "rgba(255,255,255,0)");
        rMask.addColorStop(0.55, "rgba(255,255,255,1)");
        rMask.addColorStop(1, "rgba(255,255,255,1)");
        rCtx.fillStyle = rMask;
        rCtx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
        hCtx.drawImage(rightLayer, 0, 0);
      }

      const leftLayer = document.createElement("canvas");
      leftLayer.width = OUTPUT_SIZE;
      leftLayer.height = OUTPUT_SIZE;
      const lCtx = leftLayer.getContext("2d");
      if (lCtx) {
        const hScale = Math.min((OUTPUT_SIZE * 0.76) / headOpaque.w, (OUTPUT_SIZE * 0.76) / headOpaque.h);
        const hw = headOpaque.w * hScale;
        const hh = headOpaque.h * hScale;
        lCtx.save();
        if (adjust.flipHead) {
          lCtx.translate(OUTPUT_SIZE, 0);
          lCtx.scale(-1, 1);
        }
        lCtx.drawImage(
          recoloredHead,
          headOpaque.x,
          headOpaque.y,
          headOpaque.w,
          headOpaque.h,
          OUTPUT_SIZE * 0.48 - hw / 2,
          OUTPUT_SIZE * 0.48 - hh / 2,
          hw,
          hh
        );
        lCtx.restore();
        lCtx.globalCompositeOperation = "destination-in";
        const lMask = lCtx.createLinearGradient(OUTPUT_SIZE * 0.44, 0, OUTPUT_SIZE * 0.56, OUTPUT_SIZE);
        lMask.addColorStop(0, "rgba(255,255,255,1)");
        lMask.addColorStop(0.45, "rgba(255,255,255,1)");
        lMask.addColorStop(0.55, "rgba(255,255,255,0)");
        lMask.addColorStop(1, "rgba(255,255,255,0)");
        lCtx.fillStyle = lMask;
        lCtx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
        hCtx.drawImage(leftLayer, 0, 0);
      }
      if (shinyHue !== 0) applyHueShiftCanvas(hdOut, shinyHue);
      outCtx.drawImage(hdOut, 0, 0);
    }
  } else {
    await new Promise((r) => setTimeout(r, 0));
    const hdOut = document.createElement("canvas");
    hdOut.width = OUTPUT_SIZE;
    hdOut.height = OUTPUT_SIZE;
    const hCtx = hdOut.getContext("2d");
    if (hCtx) {
      const workOut = document.createElement("canvas");
      workOut.width = ANIME_WORK_SIZE;
      workOut.height = ANIME_WORK_SIZE;
      const wCtx = workOut.getContext("2d");
      if (wCtx) {
        runAnatomicalComposition(
          wCtx,
          ANIME_WORK_SIZE,
          head,
          body,
          core,
          headCanvas,
          bodyCanvas,
          coreCanvas,
          adjust,
          false
        );
        hCtx.drawImage(workOut, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      }
      if (shinyHue !== 0) applyHueShiftCanvas(hdOut, shinyHue);
      outCtx.drawImage(hdOut, 0, 0);
    }
  }

  try {
    const dataUrl = out.toDataURL("image/png");
    setCache(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return drawResilientMonogram(head, body, core);
  }
}
