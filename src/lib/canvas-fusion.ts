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
 * Deterministic 5-cluster K-Means perceptual palette extractor.
 */
function extractKMeansPalette(
  canvas: HTMLCanvasElement,
  fallbackType: string,
  k = 5
): RgbCluster[] {
  const [fr, fg, fb] = hexToRgb(TYPE_COLORS[fallbackType] ?? "#00f2ff");
  const fallbackRamp: RgbCluster[] = [0.55, 0.78, 1.0, 1.15, 1.32].map((mul) => {
    const r = Math.min(245, Math.round(fr * mul));
    const g = Math.min(245, Math.round(fg * mul));
    const b = Math.min(245, Math.round(fb * mul));
    return { r, g, b, lum: relativeLuminance(r, g, b) };
  });

  const ctx = canvas.getContext("2d");
  if (!ctx) return fallbackRamp;

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const samples: Array<[number, number, number]> = [];
  const stride = canvas.width <= 96 ? 4 : 12;

  for (let i = 0; i < data.length; i += stride) {
    if (data[i + 3] < 130) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [, s, l] = rgbToHsl(r, g, b);
    if (l < 0.14 || (l > 0.92 && s < 0.14)) continue;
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
  for (let iter = 0; iter < 6; iter++) {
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

function mapColorBetweenPalettes(
  r: number,
  g: number,
  b: number,
  l: number,
  srcPalette: RgbCluster[],
  dstPalette: RgbCluster[],
  strength = 0.94
): [number, number, number] {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let c = 0; c < srcPalette.length; c++) {
    const dr = r - srcPalette[c].r;
    const dg = g - srcPalette[c].g;
    const db = b - srcPalette[c].b;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = c;
    }
  }
  const srcCluster = srcPalette[bestIdx];
  const dstCluster = dstPalette[Math.min(dstPalette.length - 1, bestIdx)];
  const lumRatio = clamp(l / Math.max(0.12, srcCluster.lum), 0.58, 1.42);
  const tr = clamp(dstCluster.r * (0.35 + 0.65 * lumRatio), 14, 250);
  const tg = clamp(dstCluster.g * (0.35 + 0.65 * lumRatio), 14, 250);
  const tb = clamp(dstCluster.b * (0.35 + 0.65 * lumRatio), 14, 250);

  return [
    Math.round(r * (1 - strength) + tr * strength),
    Math.round(g * (1 - strength) + tg * strength),
    Math.round(b * (1 - strength) + tb * strength),
  ];
}

function recolorCanvasKMeans(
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
    if (l < 0.14 || (l > 0.92 && s < 0.16)) continue;

    const [nr, ng, nb] = mapColorBetweenPalettes(r, g, b, l, srcPalette, dstPalette, strength);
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
  if (l < 0.14 || l > 0.92) return rgb;
  return mapColorBetweenPalettes(rgb[0], rgb[1], rgb[2], l, srcPalette, dstPalette, 0.94);
}

function applyHueShiftCanvas(canvas: HTMLCanvasElement, hueDeg: number): void {
  if (hueDeg === 0) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const shift = ((hueDeg % 360) + 360) % 360 / 360;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) continue;
    const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
    if (l < 0.14 || s < 0.08 || (l > 0.92 && s < 0.14)) continue;
    const [nr, ng, nb] = hslToRgb((h + shift) % 1, Math.min(0.95, s * 1.08), l);
    d[i] = nr;
    d[i + 1] = ng;
    d[i + 2] = nb;
  }
  ctx.putImageData(imgData, 0, 0);
}

function resolvePixelHeadBox(species: FusionSpecies, workSize: number, rawOpaque: PixelBox): PixelBox {
  if (species.hb && species.hb.length === 4) {
    const [px, py, pw, ph] = species.hb;
    const padX = Math.round((pw / 1000) * workSize * 0.1);
    const padY = Math.round((ph / 1000) * workSize * 0.1);
    const x = clamp(Math.round((px / 1000) * workSize) - padX, 0, workSize - 16);
    const y = clamp(Math.round((py / 1000) * workSize) - padY, 0, workSize - 16);
    const w = clamp(Math.round((pw / 1000) * workSize) + padX * 2, 16, workSize - x);
    const h = clamp(Math.round((ph / 1000) * workSize) + padY * 2, 16, workSize - y);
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
 * Erases Body's original upper cranium while softly inpainting the neck collar using
 * Body's harmonized torso color (`tc`) so zero original eyes/ears poke out behind Head.
 */
function removeAndInpaintBodyHead(
  bodyCanvas: HTMLCanvasElement,
  bodyHeadBox: PixelBox,
  neckY: number,
  collarRgb: [number, number, number]
): void {
  const ctx = bodyCanvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = bodyCanvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  const cx = bodyHeadBox.x + bodyHeadBox.w / 2;
  const cy = bodyHeadBox.y + bodyHeadBox.h * 0.48;
  const rx = Math.max(8, bodyHeadBox.w * 0.46);
  const ry = Math.max(8, bodyHeadBox.h * 0.46);

  const yStart = clamp(Math.floor(bodyHeadBox.y - 2), 0, height - 1);
  const yEnd = clamp(Math.ceil(Math.max(bodyHeadBox.y + bodyHeadBox.h, neckY + 4)), 0, height - 1);
  const xStart = clamp(Math.floor(cx - rx * 1.15), 0, width - 1);
  const xEnd = clamp(Math.ceil(cx + rx * 1.15), 0, width - 1);

  for (let y = yStart; y <= yEnd; y++) {
    const dy = (y - cy) / ry;
    for (let x = xStart; x <= xEnd; x++) {
      const dx = (x - cx) / rx;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 1.05) continue;

      const idx = (y * width + x) * 4;
      if (d[idx + 3] < 16) continue;

      // Upper cranial region gets cleanly removed so top-facing ears/snouts don't leak out
      if (y < neckY - bodyHeadBox.h * 0.14 && dist < 0.85) {
        d[idx + 3] = 0;
        continue;
      }

      // Lower neck / collar zone gets smoothly painted with torso color so chin sits solidly
      const inpaintBlend = clamp(1 - dist, 0, 1) * 0.85;
      d[idx] = Math.round(d[idx] * (1 - inpaintBlend) + collarRgb[0] * inpaintBlend);
      d[idx + 1] = Math.round(d[idx + 1] * (1 - inpaintBlend) + collarRgb[1] * inpaintBlend);
      d[idx + 2] = Math.round(d[idx + 2] * (1 - inpaintBlend) + collarRgb[2] * inpaintBlend);
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

function buildHeadStamp(
  headCanvas: HTMLCanvasElement,
  headBox: PixelBox,
  flipHorizontal: boolean,
  crispPixel: boolean
): HTMLCanvasElement {
  const stamp = document.createElement("canvas");
  stamp.width = headBox.w;
  stamp.height = headBox.h;
  const ctx = stamp.getContext("2d");
  if (!ctx) return stamp;

  ctx.imageSmoothingEnabled = !crispPixel;
  ctx.save();
  if (flipHorizontal) {
    ctx.translate(stamp.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(
    headCanvas,
    headBox.x,
    headBox.y,
    headBox.w,
    headBox.h,
    0,
    0,
    stamp.width,
    stamp.height
  );
  ctx.restore();

  // Jawline taper: preserves upper ears/crests 100%, gently rounds bottom neck seam
  const imgData = ctx.getImageData(0, 0, stamp.width, stamp.height);
  const d = imgData.data;
  const cx = stamp.width / 2;
  const cy = stamp.height * 0.46;
  const rx = stamp.width * 0.52;
  const ry = stamp.height * 0.54;

  for (let y = 0; y < stamp.height; y++) {
    const ny = (y - cy) / ry;
    for (let x = 0; x < stamp.width; x++) {
      const idx = (y * stamp.width + x) * 4;
      if (d[idx + 3] === 0) continue;
      const nx = (x - cx) / rx;
      // Preserve upper ear/crest pixels tightly, taper lower chin corners cleanly
      const vertWeight = ny > 0.2 ? ny * ny * 1.25 : ny * ny * 0.72;
      const dist = Math.sqrt(nx * nx + vertWeight);
      if (crispPixel) {
        if (dist > 0.98) d[idx + 3] = 0;
      } else if (dist > 0.78) {
        const fade = clamp(1 - (dist - 0.78) / 0.22, 0, 1);
        d[idx + 3] = Math.round(d[idx + 3] * fade);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return stamp;
}

function crispenPixelSprite(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const srcData = ctx.getImageData(0, 0, width, height);
  const s = srcData.data;

  for (let i = 0; i < s.length; i += 4) {
    if (s[i + 3] < 115) {
      s[i + 3] = 0;
    } else {
      s[i] = Math.min(255, Math.round(s[i] / 8) * 8);
      s[i + 1] = Math.min(255, Math.round(s[i + 1] / 8) * 8);
      s[i + 2] = Math.min(255, Math.round(s[i + 2] / 8) * 8);
      s[i + 3] = 255;
    }
  }

  const dstData = ctx.createImageData(width, height);
  const d = dstData.data;
  d.set(s);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (s[idx + 3] > 0) continue;
      const hasOpaqueNeighbor =
        s[((y - 1) * width + x) * 4 + 3] > 0 ||
        s[((y + 1) * width + x) * 4 + 3] > 0 ||
        s[(y * width + (x - 1)) * 4 + 3] > 0 ||
        s[(y * width + (x + 1)) * 4 + 3] > 0;
      if (hasOpaqueNeighbor) {
        d[idx] = 22;
        d[idx + 1] = 26;
        d[idx + 2] = 38;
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

  const headPalette = extractKMeansPalette(headCanvas, head.types[0], 5);
  const bodyPalette = extractKMeansPalette(bodyCanvas, body.types[0], 5);
  const corePalette = core && coreCanvas ? extractKMeansPalette(coreCanvas, core.types[0], 5) : null;

  const baseTorsoRgb: [number, number, number] = body.tc ?? [128, 128, 128];

  let finalBody = bodyCanvas;
  let finalHead = headCanvas;
  let finalTorsoRgb = baseTorsoRgb;

  if (corePalette) {
    finalBody = recolorCanvasKMeans(bodyCanvas, corePalette, bodyPalette, 0.94);
    finalHead = recolorCanvasKMeans(headCanvas, corePalette, headPalette, 0.72);
    finalTorsoRgb = recolorSingleRgb(baseTorsoRgb, bodyPalette, corePalette);
  } else if (adjust.invertPalette) {
    finalHead = recolorCanvasKMeans(headCanvas, bodyPalette, headPalette, 0.94);
  } else {
    finalBody = recolorCanvasKMeans(bodyCanvas, headPalette, bodyPalette, 0.94);
    finalTorsoRgb = recolorSingleRgb(baseTorsoRgb, bodyPalette, headPalette);
  }

  // Note: official-artwork normalized coords apply natively in ANIME_WORK_SIZE;
  // in PIXEL_WORK_SIZE (`sprites/pokemon/{id}.png`), sprite proportions differ slightly,
  // so scale relative to body/head opaque box or fall back cleanly!
  const bodyHeadBox = resolvePixelHeadBox(body, workSize, bodyOpaque);
  const neckNormX = body.nk ? body.nk[0] / 1000 : (bodyHeadBox.x + bodyHeadBox.w / 2) / workSize;
  const neckNormY = body.nk ? body.nk[1] / 1000 : (bodyHeadBox.y + bodyHeadBox.h * 0.92) / workSize;
  const targetHeadScale = (body.nk ? body.nk[2] / 1000 : 0.44) * (adjust.hs / 100);

  const neckX = neckNormX * workSize;
  const neckY = neckNormY * workSize;

  removeAndInpaintBodyHead(finalBody, bodyHeadBox, neckY, finalTorsoRgb);

  const fitScale = Math.min((workSize * 0.84) / workSize, (workSize * 0.84) / workSize);
  const dx = (workSize - workSize * fitScale) / 2;
  const dy = (workSize - workSize * fitScale) / 2;

  targetCtx.drawImage(finalBody, 0, 0, workSize, workSize, dx, dy, workSize * fitScale, workSize * fitScale);

  const headCutBox = resolvePixelHeadBox(head, workSize, headOpaque);
  const headStamp = buildHeadStamp(finalHead, headCutBox, adjust.flipHead, crispPixel);

  const maxBodySpan = Math.max(bodyOpaque.w, bodyOpaque.h);
  const desiredHeadSize = clamp(maxBodySpan * targetHeadScale, workSize * 0.24, workSize * 0.56);
  const hScale = Math.min(desiredHeadSize / headStamp.width, desiredHeadSize / headStamp.height);
  const hw = headStamp.width * hScale;
  const hh = headStamp.height * hScale;

  const nudgeScale = workSize / OUTPUT_SIZE;
  const anchorX = dx + neckX * fitScale + adjust.hx * nudgeScale;
  const anchorY = dy + neckY * fitScale + adjust.hy * nudgeScale;

  const hx = clamp(anchorX - hw / 2, 2, workSize - hw - 2);
  const hy = clamp(anchorY - hh * 0.78, 2, workSize - hh - 2);

  targetCtx.save();
  if (!crispPixel) {
    targetCtx.shadowColor = "rgba(12, 16, 28, 0.48)";
    targetCtx.shadowBlur = 7;
    targetCtx.shadowOffsetY = 3;
  }
  targetCtx.drawImage(headStamp, hx, hy, hw, hh);
  targetCtx.restore();
}

export async function synthesizeFusionSprite(
  head: FusionSpecies,
  body: FusionSpecies,
  mode: SynthMode = "anime",
  core: FusionSpecies | null = null,
  shinyHue = 0,
  adjust: AnatomyAdjustments = DEFAULT_ANATOMY_ADJUST
): Promise<string> {
  const cacheKey = `${head.id}:${body.id}:${core?.id ?? 0}:${mode}:${shinyHue}:${adjust.hx}:${adjust.hy}:${adjust.hs}:${adjust.flipHead ? 1 : 0}:${adjust.invertPalette ? 1 : 0}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  // Use official-artwork (which has exact precomputed `hb`/`nk`/`tc` coordinates!) for anime/palette/hybrid,
  // and crisp quantized official-artwork -> 96x96 pixel grid for `pixel` mode so `hb`/`nk` align identically!
  const workSize = mode === "pixel" ? PIXEL_WORK_SIZE : ANIME_WORK_SIZE;
  const smooth = mode !== "pixel";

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
    const workOut = document.createElement("canvas");
    workOut.width = PIXEL_WORK_SIZE;
    workOut.height = PIXEL_WORK_SIZE;
    const wCtx = workOut.getContext("2d");
    if (wCtx) {
      wCtx.imageSmoothingEnabled = false;
      runAnatomicalComposition(
        wCtx,
        PIXEL_WORK_SIZE,
        head,
        body,
        core,
        headCanvas,
        bodyCanvas,
        coreCanvas,
        adjust,
        true
      );
      crispenPixelSprite(workOut);
      if (shinyHue !== 0) applyHueShiftCanvas(workOut, shinyHue);
      outCtx.imageSmoothingEnabled = false;
      outCtx.drawImage(workOut, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    }
  } else if (mode === "palette") {
    const bodyOpaque = computeOpaqueBox(bodyCanvas);
    const bodyPalette = extractKMeansPalette(bodyCanvas, body.types[0], 5);
    const headPalette = extractKMeansPalette(headCanvas, head.types[0], 5);
    const donorPalette =
      core && coreCanvas ? extractKMeansPalette(coreCanvas, core.types[0], 5) : headPalette;
    const recolored = recolorCanvasKMeans(bodyCanvas, donorPalette, bodyPalette, 0.95);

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
    const bodyPalette = extractKMeansPalette(bodyCanvas, body.types[0], 5);
    const headPalette = extractKMeansPalette(headCanvas, head.types[0], 5);
    const donorPalette =
      core && coreCanvas ? extractKMeansPalette(coreCanvas, core.types[0], 5) : headPalette;
    const recoloredBody = recolorCanvasKMeans(
      bodyCanvas,
      adjust.invertPalette ? bodyPalette : donorPalette,
      bodyPalette,
      0.92
    );
    const recoloredHead = adjust.invertPalette
      ? recolorCanvasKMeans(headCanvas, bodyPalette, headPalette, 0.92)
      : core && coreCanvas
        ? recolorCanvasKMeans(headCanvas, donorPalette, headPalette, 0.65)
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
        const hScale = Math.min((OUTPUT_SIZE * 0.74) / headOpaque.w, (OUTPUT_SIZE * 0.74) / headOpaque.h);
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
    // "anime": Full Sugimori Artwork + Precomputed Cranial/Neck Landmarks + Torso Inpaint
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
          !smooth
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
