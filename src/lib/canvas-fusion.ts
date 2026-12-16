import {
  type FusionSpecies,
  TYPE_COLORS,
  fuseSpeciesName,
  fuseTripleName,
  getOfficialArtworkUrl,
  getPixelSpriteUrl,
} from "./fusion-engine";

export type SynthMode = "pixel" | "palette" | "splice" | "hybrid";

const OUTPUT_SIZE = 288;
const PIXEL_WORK_SIZE = 96;
const HD_WORK_SIZE = 256;
const MAX_CACHE_ENTRIES = 120;
const synthCache = new Map<string, string>();

interface OpaqueBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  topCenterX: number;
}

interface RgbCluster {
  r: number;
  g: number;
  b: number;
  lum: number;
}

interface HeadCoreBox {
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  neckY: number;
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

async function loadArtworkForMode(
  nationalId: number,
  preferPixel: boolean
): Promise<{ img: HTMLImageElement | null; isPixel: boolean }> {
  if (preferPixel) {
    const px = await loadCorsImage(getPixelSpriteUrl(nationalId));
    if (px) return { img: px, isPixel: true };
  }
  const art = await loadCorsImage(getOfficialArtworkUrl(nationalId));
  if (art) return { img: art, isPixel: false };
  const pxFallback = await loadCorsImage(getPixelSpriteUrl(nationalId));
  return { img: pxFallback, isPixel: Boolean(pxFallback) };
}

function imageToCanvas(
  img: HTMLImageElement,
  size: number,
  crispPixel = false
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = !crispPixel;
  ctx.drawImage(img, 0, 0, size, size);
  return canvas;
}

function computeOpaqueBounds(canvas: HTMLCanvasElement): OpaqueBounds {
  const ctx = canvas.getContext("2d");
  const fallback: OpaqueBounds = {
    x: 0,
    y: 0,
    w: canvas.width,
    h: canvas.height,
    topCenterX: canvas.width / 2,
  };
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

  const boxH = maxY - minY + 1;
  const topCutoff = minY + Math.max(6, Math.floor(boxH * 0.24));
  let sumX = 0;
  let countX = 0;
  for (let y = minY; y <= topCutoff; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        sumX += x;
        countX++;
      }
    }
  }

  return {
    x: minX,
    y: minY,
    w: maxX - minX + 1,
    h: boxH,
    topCenterX: countX > 0 ? sumX / countX : (minX + maxX) / 2,
  };
}

/**
 * Deterministic 5-cluster K-Means perceptual palette extractor.
 * Ignores outline black and specular white so clusters capture true Pokémon body colors.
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

  // Deterministic initialization sorted by luminance so clustering never jitters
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

/**
 * Maps Body pixels onto Donor K-Means palette ramp while preserving dark ink outlines,
 * white highlights, and subtle internal shading variance.
 */
function recolorCanvasKMeans(
  bodyCanvas: HTMLCanvasElement,
  donorPalette: RgbCluster[],
  bodyPalette: RgbCluster[],
  strength = 0.92
): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = bodyCanvas.width;
  copy.height = bodyCanvas.height;
  const ctx = copy.getContext("2d");
  if (!ctx) return copy;

  ctx.drawImage(bodyCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, copy.width, copy.height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [, s, l] = rgbToHsl(r, g, b);

    // Preserve ink outlines and eye/highlight whites
    if (l < 0.14 || (l > 0.92 && s < 0.16)) continue;

    // Nearest cluster in Body's own sorted 5-cluster K-Means ramp
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let c = 0; c < bodyPalette.length; c++) {
      const dr = r - bodyPalette[c].r;
      const dg = g - bodyPalette[c].g;
      const db = b - bodyPalette[c].b;
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = c;
      }
    }

    const srcCluster = bodyPalette[bestIdx];
    const dstCluster = donorPalette[Math.min(donorPalette.length - 1, bestIdx)];

    // Preserve intra-cluster shading deltas so form & 3D volume stay crisp
    const lumRatio = Math.max(0.55, Math.min(1.45, l / Math.max(0.12, srcCluster.lum)));
    const targetR = Math.min(250, Math.max(12, dstCluster.r * (0.35 + 0.65 * lumRatio)));
    const targetG = Math.min(250, Math.max(12, dstCluster.g * (0.35 + 0.65 * lumRatio)));
    const targetB = Math.min(250, Math.max(12, dstCluster.b * (0.35 + 0.65 * lumRatio)));

    d[i] = Math.round(r * (1 - strength) + targetR * strength);
    d[i + 1] = Math.round(g * (1 - strength) + targetG * strength);
    d[i + 2] = Math.round(b * (1 - strength) + targetB * strength);
  }

  ctx.putImageData(imgData, 0, 0);
  return copy;
}

function applyHueShiftCanvas(canvas: HTMLCanvasElement, hueDeg: number): HTMLCanvasElement {
  if (hueDeg === 0) return canvas;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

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
  return canvas;
}

/**
 * Wing-safe neck-pinch detector: locates the compact head zone around topCenterX
 * and rejects wide horizontal protrusions (wings, capes, tails).
 */
function detectHeadCore(canvas: HTMLCanvasElement, bounds: OpaqueBounds): HeadCoreBox {
  const ctx = canvas.getContext("2d");
  const fallback: HeadCoreBox = {
    cropX: Math.max(0, Math.round(bounds.topCenterX - bounds.w * 0.28)),
    cropY: bounds.y,
    cropW: Math.max(20, Math.round(bounds.w * 0.56)),
    cropH: Math.max(20, Math.round(bounds.h * 0.42)),
    neckY: Math.round(bounds.y + bounds.h * 0.4),
  };
  if (!ctx) return fallback;

  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;

  const searchEndY = Math.min(height - 1, bounds.y + Math.round(bounds.h * 0.48));
  const minBandY = bounds.y + Math.round(bounds.h * 0.24);
  const maxBandY = bounds.y + Math.round(bounds.h * 0.44);

  let bestNeckY = Math.round(bounds.y + bounds.h * 0.39);
  let minRowWidth = Infinity;
  const maxHalfSpan = Math.max(12, Math.round(bounds.w * 0.31));

  for (let y = bounds.y; y <= searchEndY; y++) {
    let rowCount = 0;
    const leftBound = Math.max(0, Math.round(bounds.topCenterX - maxHalfSpan));
    const rightBound = Math.min(width - 1, Math.round(bounds.topCenterX + maxHalfSpan));
    for (let x = leftBound; x <= rightBound; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) rowCount++;
    }
    if (y >= minBandY && y <= maxBandY && rowCount > 4 && rowCount < minRowWidth) {
      minRowWidth = rowCount;
      bestNeckY = y;
    }
  }

  const cropH = Math.max(18, bestNeckY - bounds.y + 4);
  const cropW = Math.min(bounds.w, Math.max(20, Math.round(maxHalfSpan * 2)));
  const cropX = Math.max(
    0,
    Math.min(width - cropW, Math.round(bounds.topCenterX - cropW / 2))
  );

  return {
    cropX,
    cropY: Math.max(0, bounds.y - 1),
    cropW,
    cropH,
    neckY: bestNeckY,
  };
}

function buildCompactHeadStamp(
  headCanvas: HTMLCanvasElement,
  coreBox: HeadCoreBox,
  crispPixel: boolean
): HTMLCanvasElement {
  const stamp = document.createElement("canvas");
  stamp.width = coreBox.cropW;
  stamp.height = coreBox.cropH;
  const ctx = stamp.getContext("2d");
  if (!ctx) return stamp;

  ctx.imageSmoothingEnabled = !crispPixel;
  ctx.drawImage(
    headCanvas,
    coreBox.cropX,
    coreBox.cropY,
    coreBox.cropW,
    coreBox.cropH,
    0,
    0,
    coreBox.cropW,
    coreBox.cropH
  );

  // Taper alpha mask: preserves top ears/horns cleanly, softly fades bottom chin & outer edges
  const imgData = ctx.getImageData(0, 0, stamp.width, stamp.height);
  const d = imgData.data;
  const cx = stamp.width / 2;
  const cy = stamp.height * 0.44;
  const rx = stamp.width * 0.5;
  const ry = stamp.height * 0.54;

  for (let y = 0; y < stamp.height; y++) {
    const ny = (y - cy) / ry;
    for (let x = 0; x < stamp.width; x++) {
      const idx = (y * stamp.width + x) * 4;
      if (d[idx + 3] === 0) continue;
      const nx = (x - cx) / rx;
      // More forgiving in upper hemisphere (horns/ears), tighter pinch toward chin
      const dist = Math.sqrt(nx * nx + (ny > 0 ? ny * ny * 1.15 : ny * ny * 0.8));
      if (crispPixel) {
        if (dist > 0.96 || (y > stamp.height - 2 && Math.abs(nx) > 0.45)) {
          d[idx + 3] = 0;
        }
      } else {
        if (dist > 0.72) {
          const fade = Math.max(0, 1 - (dist - 0.72) / 0.28);
          d[idx + 3] = Math.round(d[idx + 3] * fade);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return stamp;
}

/**
 * Softly suppresses Body's upper head pixels inside the neck-anchor ellipse so
 * Body's original eyes/antennas don't collide behind the spliced Head.
 */
function suppressBodyHead(
  bodyCanvas: HTMLCanvasElement,
  bounds: OpaqueBounds,
  headZoneScale = 0.34
): void {
  const ctx = bodyCanvas.getContext("2d");
  if (!ctx) return;

  const { width, height } = bodyCanvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  const cx = bounds.topCenterX;
  const cy = bounds.y + bounds.h * 0.18;
  const rx = bounds.w * 0.28;
  const ry = bounds.h * headZoneScale * 0.55;

  for (let y = Math.max(0, bounds.y - 2); y < Math.min(height, Math.ceil(cy + ry * 1.2)); y++) {
    const dy = (y - cy) / Math.max(1, ry);
    for (let x = Math.max(0, Math.floor(cx - rx * 1.2)); x < Math.min(width, Math.ceil(cx + rx * 1.2)); x++) {
      const dx = (x - cx) / Math.max(1, rx);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 1.0) {
        const idx = (y * width + x) * 4;
        const keep = dist < 0.55 ? 0.08 : (dist - 0.55) / 0.45;
        d[idx + 3] = Math.round(d[idx + 3] * keep);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Quantizes alpha + colors cleanly on SV 3D 96x96 thumbnails and re-inks crisp 1px
 * dark pixel-art outlines so Gen 8-9 Pokémon match classic Gen 5 pixel style.
 */
function crispenPixelSprite(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const srcData = ctx.getImageData(0, 0, width, height);
  const s = srcData.data;

  // Step 1: Remove muddy anti-aliased semi-transparency and snap RGB slightly into retro steps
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

  // Step 2: 1px dark outline around fully opaque pixel silhouette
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

export async function synthesizeFusionSprite(
  head: FusionSpecies,
  body: FusionSpecies,
  mode: SynthMode = "pixel",
  core: FusionSpecies | null = null,
  shinyHue = 0
): Promise<string> {
  const cacheKey = `${head.id}:${body.id}:${core?.id ?? 0}:${mode}:${shinyHue}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const isPixelMode = mode === "pixel";
  const workSize = isPixelMode ? PIXEL_WORK_SIZE : HD_WORK_SIZE;

  const [headRes, bodyRes, coreRes] = await Promise.all([
    loadArtworkForMode(head.id, isPixelMode),
    loadArtworkForMode(body.id, isPixelMode),
    core ? loadArtworkForMode(core.id, isPixelMode) : Promise.resolve({ img: null, isPixel: false }),
  ]);

  if (!headRes.img || !bodyRes.img) {
    return drawResilientMonogram(head, body, core);
  }

  const headCanvas = imageToCanvas(headRes.img, workSize, isPixelMode);
  const bodyCanvas = imageToCanvas(bodyRes.img, workSize, isPixelMode);
  const paletteDonorCanvas = coreRes.img
    ? imageToCanvas(coreRes.img, workSize, isPixelMode)
    : headCanvas;

  const headBounds = computeOpaqueBounds(headCanvas);
  const bodyBounds = computeOpaqueBounds(bodyCanvas);

  const donorSpecies = core ?? head;
  const donorPalette = extractKMeansPalette(paletteDonorCanvas, donorSpecies.types[0], 5);
  const bodyPalette = extractKMeansPalette(bodyCanvas, body.types[0], 5);

  // Recolor Body using 5-cluster K-Means palette from Head (or Core in 3-way fusion!)
  const recoloredBody = recolorCanvasKMeans(bodyCanvas, donorPalette, bodyPalette, 0.94);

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

      // Recolor Head toward Core as well when in 3-way Triple Fusion mode
      const workingHead = core
        ? recolorCanvasKMeans(
            headCanvas,
            donorPalette,
            extractKMeansPalette(headCanvas, head.types[0], 5),
            0.55
          )
        : headCanvas;

      suppressBodyHead(recoloredBody, bodyBounds, 0.32);

      const bScale = Math.min(
        (PIXEL_WORK_SIZE * 0.78) / bodyBounds.w,
        (PIXEL_WORK_SIZE * 0.78) / bodyBounds.h
      );
      const bw = Math.round(bodyBounds.w * bScale);
      const bh = Math.round(bodyBounds.h * bScale);
      const bx = Math.round((PIXEL_WORK_SIZE - bw) / 2);
      const by = Math.round(PIXEL_WORK_SIZE - bh - 5);

      wCtx.drawImage(
        recoloredBody,
        bodyBounds.x,
        bodyBounds.y,
        bodyBounds.w,
        bodyBounds.h,
        bx,
        by,
        bw,
        bh
      );

      const coreBox = detectHeadCore(workingHead, headBounds);
      const headStamp = buildCompactHeadStamp(workingHead, coreBox, true);
      const targetHeadBox = Math.max(26, Math.min(42, Math.round(Math.max(bw, bh) * 0.48)));
      const hScale = Math.min(targetHeadBox / headStamp.width, targetHeadBox / headStamp.height);
      const hw = Math.round(headStamp.width * hScale);
      const hh = Math.round(headStamp.height * hScale);

      const anchorX = bx + (bodyBounds.topCenterX - bodyBounds.x) * bScale;
      const anchorY = by + bh * 0.14;
      const hx = Math.max(2, Math.min(PIXEL_WORK_SIZE - hw - 2, Math.round(anchorX - hw / 2)));
      const hy = Math.max(2, Math.round(anchorY - hh * 0.42));

      wCtx.drawImage(headStamp, hx, hy, hw, hh);
      crispenPixelSprite(workOut);
      if (shinyHue !== 0) applyHueShiftCanvas(workOut, shinyHue);

      outCtx.imageSmoothingEnabled = false;
      outCtx.drawImage(workOut, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    }
  } else if (mode === "palette") {
    const hdOut = document.createElement("canvas");
    hdOut.width = OUTPUT_SIZE;
    hdOut.height = OUTPUT_SIZE;
    const hCtx = hdOut.getContext("2d");
    if (hCtx) {
      const targetBox = OUTPUT_SIZE * 0.84;
      const scale = Math.min(targetBox / bodyBounds.w, targetBox / bodyBounds.h);
      const dw = bodyBounds.w * scale;
      const dh = bodyBounds.h * scale;
      hCtx.drawImage(
        recoloredBody,
        bodyBounds.x,
        bodyBounds.y,
        bodyBounds.w,
        bodyBounds.h,
        (OUTPUT_SIZE - dw) / 2,
        (OUTPUT_SIZE - dh) / 2,
        dw,
        dh
      );
      if (shinyHue !== 0) applyHueShiftCanvas(hdOut, shinyHue);
      outCtx.drawImage(hdOut, 0, 0);
    }
  } else if (mode === "hybrid") {
    // Crisp harmonized 50/50 split blend: zero semi-transparent ghost overlap
    const hdOut = document.createElement("canvas");
    hdOut.width = OUTPUT_SIZE;
    hdOut.height = OUTPUT_SIZE;
    const hCtx = hdOut.getContext("2d");
    if (hCtx) {
      const bScale = Math.min((OUTPUT_SIZE * 0.78) / bodyBounds.w, (OUTPUT_SIZE * 0.78) / bodyBounds.h);
      const bw = bodyBounds.w * bScale;
      const bh = bodyBounds.h * bScale;

      const rightLayer = document.createElement("canvas");
      rightLayer.width = OUTPUT_SIZE;
      rightLayer.height = OUTPUT_SIZE;
      const rCtx = rightLayer.getContext("2d");
      if (rCtx) {
        rCtx.drawImage(
          recoloredBody,
          bodyBounds.x,
          bodyBounds.y,
          bodyBounds.w,
          bodyBounds.h,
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
        const workingHead = core
          ? recolorCanvasKMeans(
              headCanvas,
              donorPalette,
              extractKMeansPalette(headCanvas, head.types[0], 5),
              0.72
            )
          : recolorCanvasKMeans(
              headCanvas,
              bodyPalette,
              extractKMeansPalette(headCanvas, head.types[0], 5),
              0.28
            );
        const hScale = Math.min((OUTPUT_SIZE * 0.74) / headBounds.w, (OUTPUT_SIZE * 0.74) / headBounds.h);
        const hw = headBounds.w * hScale;
        const hh = headBounds.h * hScale;
        lCtx.drawImage(
          workingHead,
          headBounds.x,
          headBounds.y,
          headBounds.w,
          headBounds.h,
          OUTPUT_SIZE * 0.48 - hw / 2,
          OUTPUT_SIZE * 0.48 - hh / 2,
          hw,
          hh
        );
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
    // "splice": HD K-Means recolored Body + body head suppression + wing-safe neck-pinch Head
    const hdOut = document.createElement("canvas");
    hdOut.width = OUTPUT_SIZE;
    hdOut.height = OUTPUT_SIZE;
    const hCtx = hdOut.getContext("2d");
    if (hCtx) {
      suppressBodyHead(recoloredBody, bodyBounds, 0.34);

      const bScale = Math.min((OUTPUT_SIZE * 0.74) / bodyBounds.w, (OUTPUT_SIZE * 0.74) / bodyBounds.h);
      const bw = bodyBounds.w * bScale;
      const bh = bodyBounds.h * bScale;
      const bx = (OUTPUT_SIZE - bw) / 2;
      const by = OUTPUT_SIZE - bh - OUTPUT_SIZE * 0.08;

      hCtx.drawImage(
        recoloredBody,
        bodyBounds.x,
        bodyBounds.y,
        bodyBounds.w,
        bodyBounds.h,
        bx,
        by,
        bw,
        bh
      );

      const workingHead = core
        ? recolorCanvasKMeans(
            headCanvas,
            donorPalette,
            extractKMeansPalette(headCanvas, head.types[0], 5),
            0.55
          )
        : headCanvas;

      const coreBox = detectHeadCore(workingHead, headBounds);
      const headStamp = buildCompactHeadStamp(workingHead, coreBox, false);
      const targetHead = Math.max(76, Math.min(OUTPUT_SIZE * 0.44, Math.max(bw, bh) * 0.48));
      const hScale = Math.min(targetHead / headStamp.width, targetHead / headStamp.height);
      const hw = headStamp.width * hScale;
      const hh = headStamp.height * hScale;

      const anchorX = bx + (bodyBounds.topCenterX - bodyBounds.x) * bScale;
      const anchorY = by + bh * 0.14;
      const hx = Math.max(8, Math.min(OUTPUT_SIZE - hw - 8, anchorX - hw / 2));
      const hy = Math.max(6, anchorY - hh * 0.4);

      hCtx.save();
      hCtx.shadowColor = "rgba(0, 0, 0, 0.42)";
      hCtx.shadowBlur = 8;
      hCtx.shadowOffsetY = 3;
      hCtx.drawImage(headStamp, hx, hy, hw, hh);
      hCtx.restore();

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
