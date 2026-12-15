import {
  type FusionSpecies,
  TYPE_COLORS,
  fuseSpeciesName,
  getFallbackPixelSpriteUrl,
  getOfficialArtworkUrl,
} from "./fusion-engine";

export type SynthMode = "splice" | "palette" | "hybrid";

const CANVAS_SIZE = 288;
const MAX_CACHE_ENTRIES = 60;
const synthCache = new Map<string, string>();

interface OpaqueBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  topCenterX: number;
}

interface HslColor {
  h: number; // 0..1
  s: number; // 0..1
  l: number; // 0..1
}

function getCache(key: string): string | undefined {
  const hit = synthCache.get(key);
  if (hit) {
    // Refresh LRU order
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

function hexToHsl(hex: string): HslColor {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgbToHsl(r * 255, g * 255, b * 255);
}

function rgbToHsl(r255: number, g255: number, b255: number): HslColor {
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h /= 6;
  return { h, s, l };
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
  const r = hueToRgb(p, q, h + 1 / 3);
  const g = hueToRgb(p, q, h);
  const b = hueToRgb(p, q, h - 1 / 3);
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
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

async function loadSpeciesArtwork(nationalId: number): Promise<HTMLImageElement | null> {
  const artwork = await loadCorsImage(getOfficialArtworkUrl(nationalId));
  if (artwork) return artwork;
  return loadCorsImage(getFallbackPixelSpriteUrl(nationalId));
}

function imageToCanvas(img: HTMLImageElement, targetSize = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0, targetSize, targetSize);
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
      const a = data[(y * width + x) * 4 + 3];
      if (a > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return fallback;

  const boxH = maxY - minY + 1;
  const topCutoff = minY + Math.max(8, Math.floor(boxH * 0.24));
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

function extractPalette(canvas: HTMLCanvasElement, fallbackType: string): HslColor[] {
  const fallbackColor = hexToHsl(TYPE_COLORS[fallbackType] ?? "#00f2ff");
  const ctx = canvas.getContext("2d");
  if (!ctx) return [fallbackColor, fallbackColor];

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const BINS = 12;
  const binCounts = new Float64Array(BINS);
  const binHueSum = new Float64Array(BINS);
  const binSatSum = new Float64Array(BINS);
  const binLumSum = new Float64Array(BINS);

  // Stride by 4px for crisp speed (~4k pixels sampled per sprite)
  for (let i = 0; i < data.length; i += 16) {
    const a = data[i + 3];
    if (a < 130) continue;
    const { h, s, l } = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (s < 0.14 || l < 0.16 || l > 0.88) continue;

    const bin = Math.min(BINS - 1, Math.floor(h * BINS));
    const weight = s * (1 - Math.abs(l - 0.5));
    binCounts[bin] += weight;
    binHueSum[bin] += h * weight;
    binSatSum[bin] += s * weight;
    binLumSum[bin] += l * weight;
  }

  const ranked = Array.from({ length: BINS }, (_, idx) => ({
    idx,
    weight: binCounts[idx],
    color:
      binCounts[idx] > 0
        ? {
            h: binHueSum[idx] / binCounts[idx],
            s: binSatSum[idx] / binCounts[idx],
            l: binLumSum[idx] / binCounts[idx],
          }
        : fallbackColor,
  }))
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight);

  if (ranked.length === 0) return [fallbackColor, fallbackColor];
  const primary = ranked[0].color;
  const secondary = ranked[1]?.color ?? primary;
  return [primary, secondary];
}

function circularHueDistance(h1: number, h2: number): number {
  const d = Math.abs(h1 - h2);
  return Math.min(d, 1 - d);
}

function recolorBodyCanvas(
  bodyCanvas: HTMLCanvasElement,
  headPalette: HslColor[],
  bodyPalette: HslColor[]
): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = bodyCanvas.width;
  copy.height = bodyCanvas.height;
  const ctx = copy.getContext("2d");
  if (!ctx) return copy;

  ctx.drawImage(bodyCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, copy.width, copy.height);
  const d = imgData.data;

  const headPrimary = headPalette[0];
  const headSecondary = headPalette[1] ?? headPrimary;
  const bodyPrimaryHue = bodyPalette[0]?.h ?? 0;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) continue;
    const { h, s, l } = rgbToHsl(d[i], d[i + 1], d[i + 2]);

    // Preserve ink outlines and pure white highlights
    if (l < 0.14 || (l > 0.92 && s < 0.15)) continue;

    if (s < 0.11) {
      // Slightly tint neutral gray surfaces toward Head's primary hue
      const [nr, ng, nb] = hslToRgb(headPrimary.h, Math.min(0.24, headPrimary.s * 0.35), l);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
      continue;
    }

    const isMainCluster = circularHueDistance(h, bodyPrimaryHue) <= 0.14;
    const target = isMainCluster ? headPrimary : headSecondary;
    const shiftedSat = Math.min(0.95, target.s * 0.65 + s * 0.35);
    const shiftedLum = Math.max(0.14, Math.min(0.9, l * 0.85 + target.l * 0.15));

    const [nr, ng, nb] = hslToRgb(target.h, shiftedSat, shiftedLum);
    d[i] = nr;
    d[i + 1] = ng;
    d[i + 2] = nb;
  }

  ctx.putImageData(imgData, 0, 0);
  return copy;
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

  const g1 = ctx.createRadialGradient(center * 0.85, center * 0.75, 10, center, center, size * 0.48);
  g1.addColorStop(0, `${c1}40`);
  g1.addColorStop(0.55, `${c2}22`);
  g1.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, size, size);
}

function buildFeatheredHeadStamp(
  headCanvas: HTMLCanvasElement,
  bounds: OpaqueBounds,
  headFraction = 0.45
): HTMLCanvasElement {
  const cropW = Math.max(32, Math.round(bounds.w * 0.76));
  const cropH = Math.max(32, Math.round(bounds.h * headFraction));
  const cropX = Math.max(
    0,
    Math.min(headCanvas.width - cropW, Math.round(bounds.topCenterX - cropW / 2))
  );
  const cropY = Math.max(0, bounds.y - 2);

  const stamp = document.createElement("canvas");
  stamp.width = cropW;
  stamp.height = cropH;
  const ctx = stamp.getContext("2d");
  if (!ctx) return stamp;

  ctx.drawImage(headCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  // Soft radial alpha mask so chin/neck blends seamlessly into Body
  ctx.globalCompositeOperation = "destination-in";
  const grad = ctx.createRadialGradient(
    cropW * 0.5,
    cropH * 0.44,
    Math.min(cropW, cropH) * 0.24,
    cropW * 0.5,
    cropH * 0.48,
    Math.max(cropW, cropH) * 0.54
  );
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.72, "rgba(255,255,255,0.95)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cropW, cropH);
  ctx.globalCompositeOperation = "source-over";

  return stamp;
}

function drawResilientMonogram(
  head: FusionSpecies,
  body: FusionSpecies
): string {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  drawTypeAura(ctx, CANVAS_SIZE, head.types[0], body.types[0]);
  ctx.strokeStyle = TYPE_COLORS[head.types[0]] ?? "#00f2ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(fuseSpeciesName(head.name, body.name), CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 8);
  return canvas.toDataURL("image/png");
}

export async function synthesizeFusionSprite(
  head: FusionSpecies,
  body: FusionSpecies,
  mode: SynthMode = "splice"
): Promise<string> {
  const cacheKey = `${head.id}:${body.id}:${mode}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const [headImg, bodyImg] = await Promise.all([
    loadSpeciesArtwork(head.id),
    loadSpeciesArtwork(body.id),
  ]);

  if (!headImg || !bodyImg) {
    return drawResilientMonogram(head, body);
  }

  const headCanvas = imageToCanvas(headImg, 256);
  const bodyCanvas = imageToCanvas(bodyImg, 256);

  const headBounds = computeOpaqueBounds(headCanvas);
  const bodyBounds = computeOpaqueBounds(bodyCanvas);

  const headPalette = extractPalette(headCanvas, head.types[0]);
  const bodyPalette = extractPalette(bodyCanvas, body.types[0]);
  const recoloredBody = recolorBodyCanvas(bodyCanvas, headPalette, bodyPalette);

  const out = document.createElement("canvas");
  out.width = CANVAS_SIZE;
  out.height = CANVAS_SIZE;
  const ctx = out.getContext("2d");
  if (!ctx) return drawResilientMonogram(head, body);

  drawTypeAura(ctx, CANVAS_SIZE, head.types[0], body.types[1] ?? body.types[0]);

  if (mode === "palette") {
    const targetBox = CANVAS_SIZE * 0.82;
    const scale = Math.min(targetBox / bodyBounds.w, targetBox / bodyBounds.h);
    const drawW = bodyBounds.w * scale;
    const drawH = bodyBounds.h * scale;
    const drawX = (CANVAS_SIZE - drawW) / 2;
    const drawY = (CANVAS_SIZE - drawH) / 2;
    ctx.drawImage(
      recoloredBody,
      bodyBounds.x,
      bodyBounds.y,
      bodyBounds.w,
      bodyBounds.h,
      drawX,
      drawY,
      drawW,
      drawH
    );
  } else if (mode === "hybrid") {
    const bodyTarget = CANVAS_SIZE * 0.78;
    const bScale = Math.min(bodyTarget / bodyBounds.w, bodyTarget / bodyBounds.h);
    const bw = bodyBounds.w * bScale;
    const bh = bodyBounds.h * bScale;
    ctx.save();
    ctx.globalAlpha = 0.94;
    ctx.drawImage(
      recoloredBody,
      bodyBounds.x,
      bodyBounds.y,
      bodyBounds.w,
      bodyBounds.h,
      CANVAS_SIZE * 0.54 - bw / 2,
      CANVAS_SIZE * 0.56 - bh / 2,
      bw,
      bh
    );
    ctx.restore();

    // Feathered upper-front Head overlay
    const hCanvas = document.createElement("canvas");
    hCanvas.width = CANVAS_SIZE;
    hCanvas.height = CANVAS_SIZE;
    const hCtx = hCanvas.getContext("2d");
    if (hCtx) {
      const headTarget = CANVAS_SIZE * 0.66;
      const hScale = Math.min(headTarget / headBounds.w, headTarget / headBounds.h);
      const hw = headBounds.w * hScale;
      const hh = headBounds.h * hScale;
      hCtx.drawImage(
        headCanvas,
        headBounds.x,
        headBounds.y,
        headBounds.w,
        headBounds.h,
        CANVAS_SIZE * 0.42 - hw / 2,
        CANVAS_SIZE * 0.42 - hh / 2,
        hw,
        hh
      );
      hCtx.globalCompositeOperation = "destination-in";
      const mask = hCtx.createLinearGradient(0, 0, CANVAS_SIZE * 0.85, CANVAS_SIZE * 0.85);
      mask.addColorStop(0, "rgba(255,255,255,0.96)");
      mask.addColorStop(0.52, "rgba(255,255,255,0.78)");
      mask.addColorStop(0.84, "rgba(255,255,255,0)");
      hCtx.fillStyle = mask;
      hCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      ctx.drawImage(hCanvas, 0, 0);
    }
  } else {
    // "splice": Palette-transferred Body + feathered Head spliced onto Body's upper anchor
    const bodyTarget = CANVAS_SIZE * 0.74;
    const bScale = Math.min(bodyTarget / bodyBounds.w, bodyTarget / bodyBounds.h);
    const bw = bodyBounds.w * bScale;
    const bh = bodyBounds.h * bScale;
    const bx = (CANVAS_SIZE - bw) / 2;
    const by = CANVAS_SIZE - bh - CANVAS_SIZE * 0.08;

    ctx.drawImage(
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

    const headStamp = buildFeatheredHeadStamp(headCanvas, headBounds, 0.46);
    const targetHeadSize = Math.max(76, Math.min(CANVAS_SIZE * 0.46, Math.max(bw, bh) * 0.52));
    const hScale = Math.min(targetHeadSize / headStamp.width, targetHeadSize / headStamp.height);
    const hw = headStamp.width * hScale;
    const hh = headStamp.height * hScale;

    const anchorX = bx + (bodyBounds.topCenterX - bodyBounds.x) * bScale;
    const anchorY = by + bh * 0.14;
    const hx = Math.max(8, Math.min(CANVAS_SIZE - hw - 8, anchorX - hw / 2));
    const hy = Math.max(6, anchorY - hh * 0.36);

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(headStamp, hx, hy, hw, hh);
    ctx.restore();
  }

  try {
    const dataUrl = out.toDataURL("image/png");
    setCache(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return drawResilientMonogram(head, body);
  }
}
