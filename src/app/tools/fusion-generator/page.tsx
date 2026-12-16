"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Dna,
  RefreshCw,
  Zap,
  Terminal,
  ArrowLeftRight,
  Lock,
  Unlock,
  Search,
  Share2,
  Check,
  Download,
  History,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  Wand2,
  Layers,
  Grid2x2,
} from "lucide-react";
import Link from "next/link";
import { useLab } from "@/context/LabContext";
import {
  FUSION_SPECIES,
  ICONIC_PRESETS,
  computeBattleRole,
  computeCombinedAbilities,
  computeDefensiveMatchups,
  computeFusedStats,
  computeFusedTypes,
  computeShinyHueShift,
  computeTripleAbilities,
  computeTripleStats,
  computeTripleTypes,
  findSpeciesByName,
  fuseSpeciesName,
  fuseTripleName,
  getAutogenFusionSpriteUrl,
  getBaseSpriteUrl,
  getCustomVariantUrl,
  getSpeciesById,
  hasOfficialIfFusion,
  type AnatomyAdjustments,
  type FusionSpecies,
  type ShinyMode,
  type SpriteVariant,
} from "@/lib/fusion-engine";
import type { SynthMode } from "@/lib/canvas-fusion";
import { trackEvent } from "@/lib/analytics";

const DEFAULT_ANATOMY_ADJUST: AnatomyAdjustments = {
  hx: 0,
  hy: 0,
  hs: 100,
  flipHead: false,
  invertPalette: false,
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "All-1,025 Pokémon Fusion Generator",
    description:
      "Fuse any two or three of 1,025 Pokémon across Generations 1–9 with Infinite Fusion custom sprites, Pixel K-Means Canvas synthesis, alt variants, shiny mode, batch generator, and weighted base stats.",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    url: "https://randompokemongenerator.info/tools/fusion-generator",
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://randompokemongenerator.info/" },
      { "@type": "ListItem", position: 2, name: "Tools", item: "https://randompokemongenerator.info/tools" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Pokémon Fusion Generator",
        item: "https://randompokemongenerator.info/tools/fusion-generator",
      },
    ],
  },
];

const DEFAULT_HEAD_ID = 25; // Pikachu
const DEFAULT_BODY_ID = 6; // Charizard
const DEFAULT_CORE_ID = 1008; // Miraidon
const HISTORY_STORAGE_KEY = "lab_fusion_history_v3";

interface HistoryEntry {
  headId: number;
  bodyId: number;
  coreId?: number;
  name: string;
  types: string[];
  bst: number;
}

interface BatchFusionItem {
  head: FusionSpecies;
  body: FusionSpecies;
  name: string;
  types: string[];
  bst: number;
  tier: string;
  hasVault: boolean;
}

type SpriteStage = "custom" | "autogen" | "synth";
type DexFilter = "all" | "if" | "legendary" | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type RandomScope = "all" | "if" | "gen9" | "legendary";

const SYNTH_MODE_LABELS: Record<SynthMode, string> = {
  anime: "Anime Cel",
  pixel: "Pixel Fusion",
  palette: "Palette Form",
  hybrid: "Crystal Split",
};

const SHINY_MODE_LABELS: Record<ShinyMode, string> = {
  none: "Normal",
  head: "Head Shiny",
  body: "Body Shiny",
  both: "Both Shiny",
};

const VARIANT_CACHE = new Map<string, SpriteVariant[]>();

async function probeCustomVariants(headIfId: number, bodyIfId: number): Promise<SpriteVariant[]> {
  const key = `${headIfId}.${bodyIfId}`;
  const cached = VARIANT_CACHE.get(key);
  if (cached) return cached;

  const suffixes: Array<"a" | "b" | "c"> = ["a", "b", "c"];
  const results = await Promise.all(
    suffixes.map(async (suffix) => {
      try {
        const res = await fetch(getCustomVariantUrl(headIfId, bodyIfId, suffix), {
          method: "HEAD",
        });
        return res.ok ? suffix : null;
      } catch {
        return null;
      }
    })
  );

  const available: SpriteVariant[] = [
    "",
    ...results.filter((s): s is "a" | "b" | "c" => s !== null),
  ];
  VARIANT_CACHE.set(key, available);
  return available;
}

function getSpeciesPoolForScope(scope: RandomScope): FusionSpecies[] {
  if (scope === "if") return FUSION_SPECIES.filter((s) => s.ifId !== null);
  if (scope === "gen9") return FUSION_SPECIES.filter((s) => s.gen === 9);
  if (scope === "legendary") return FUSION_SPECIES.filter((s) => s.isLegendary || s.isMythical);
  return FUSION_SPECIES;
}

function pickRandomId(scope: RandomScope, excludeIds: number[] = []): number {
  const pool = getSpeciesPoolForScope(scope);
  if (pool.length === 0) return DEFAULT_HEAD_ID;
  const blocked = new Set(excludeIds);
  let candidate = pool[Math.floor(Math.random() * pool.length)].id;
  if (pool.length > blocked.size) {
    let guard = 0;
    while (blocked.has(candidate) && guard < 20) {
      candidate = pool[Math.floor(Math.random() * pool.length)].id;
      guard++;
    }
  }
  return candidate;
}

const INITIAL_BATCH_PAIRS: Array<[number, number]> = [
  [25, 6], // Pikachu x Charizard (IF Vault)
  [6, 1008], // Charizard x Miraidon (Gen 9)
  [658, 887], // Greninja x Dragapult (Gen 6 x Gen 8)
  [150, 448], // Mewtwo x Lucario (IF Vault)
  [384, 888], // Rayquaza x Zacian (Gen 3 x Gen 8)
  [197, 1007], // Umbreon x Koraidon (Gen 2 x Gen 9)
];

function buildDeterministicBatch(): BatchFusionItem[] {
  return INITIAL_BATCH_PAIRS.map(([hId, bId]) => {
    const head = getSpeciesById(hId) ?? FUSION_SPECIES[0];
    const body = getSpeciesById(bId) ?? FUSION_SPECIES[5];
    const stats = computeFusedStats(head, body);
    return {
      head,
      body,
      name: fuseSpeciesName(head.name, body.name),
      types: computeFusedTypes(head.types, body.types),
      bst: stats.bst,
      tier: stats.tier,
      hasVault: hasOfficialIfFusion(head, body),
    };
  });
}

function buildBatchPairs(scope: RandomScope, lockedHead?: FusionSpecies): BatchFusionItem[] {
  const pool = getSpeciesPoolForScope(scope);
  const items: BatchFusionItem[] = [];
  const used = new Set<string>();

  for (let i = 0; i < 6 && pool.length >= 2; i++) {
    let head = lockedHead ?? pool[Math.floor(Math.random() * pool.length)];
    let body = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while ((head.id === body.id || used.has(`${head.id}-${body.id}`)) && guard < 25) {
      if (!lockedHead) head = pool[Math.floor(Math.random() * pool.length)];
      body = pool[Math.floor(Math.random() * pool.length)];
      guard++;
    }
    used.add(`${head.id}-${body.id}`);
    const stats = computeFusedStats(head, body);
    items.push({
      head,
      body,
      name: fuseSpeciesName(head.name, body.name),
      types: computeFusedTypes(head.types, body.types),
      bst: stats.bst,
      tier: stats.tier,
      hasVault: hasOfficialIfFusion(head, body),
    });
  }
  return items;
}

function FusionSprite({
  head,
  body,
  core = null,
  synthMode,
  preferSynth,
  customVariant = "",
  shinyHue = 0,
  adjust = DEFAULT_ANATOMY_ADJUST,
  sizeClass = "w-56 h-56",
  compact = false,
  onResolvedUrl,
  onStageChange,
}: {
  head: FusionSpecies;
  body: FusionSpecies;
  core?: FusionSpecies | null;
  synthMode: SynthMode;
  preferSynth: boolean;
  customVariant?: SpriteVariant;
  shinyHue?: number;
  adjust?: AnatomyAdjustments;
  sizeClass?: string;
  compact?: boolean;
  onResolvedUrl?: (url: string | null) => void;
  onStageChange?: (stage: SpriteStage) => void;
}) {
  const vaultAvailable = !core && hasOfficialIfFusion(head, body);
  const [stage, setStage] = useState<SpriteStage>(
    vaultAvailable && !preferSynth ? "custom" : "synth"
  );
  const [synthUrl, setSynthUrl] = useState<string | null>(null);
  const [inView, setInView] = useState<boolean>(!compact);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!compact) return;
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      const id = globalThis.setTimeout(() => setInView(true), 250);
      return () => globalThis.clearTimeout(id);
    }
    const el = boxRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: "240px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [compact]);

  const remoteSrc =
    stage === "custom" && head.ifId && body.ifId
      ? getCustomVariantUrl(head.ifId, body.ifId, customVariant)
      : stage === "autogen" && head.ifId && body.ifId
        ? getAutogenFusionSpriteUrl(head.ifId, body.ifId)
        : null;

  useEffect(() => {
    if (stage !== "synth" || !inView) return;
    let active = true;
    import("@/lib/canvas-fusion")
      .then(({ synthesizeFusionSprite }) =>
        synthesizeFusionSprite(head, body, synthMode, core, shinyHue, adjust)
      )
      .then((url) => {
        if (active) setSynthUrl(url);
      })
      .catch(() => {
        if (active) setSynthUrl(null);
      });
    return () => {
      active = false;
    };
  }, [stage, inView, head, body, core, synthMode, shinyHue, adjust]);

  const resolvedSrc = stage === "synth" ? synthUrl : remoteSrc;

  useEffect(() => {
    if (onResolvedUrl) onResolvedUrl(resolvedSrc);
  }, [resolvedSrc, onResolvedUrl]);

  useEffect(() => {
    if (onStageChange) onStageChange(stage);
  }, [stage, onStageChange]);

  const handleImageError = () => {
    if (stage === "custom") {
      setStage("autogen");
    } else if (stage === "autogen") {
      setStage("synth");
    }
  };

  const applyCssHue = stage !== "synth" && shinyHue !== 0;

  return (
    <div ref={boxRef} className="flex flex-col items-center gap-3">
      <div className={`${sizeClass} relative flex items-center justify-center group`}>
        {resolvedSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${head.id}-${body.id}-${core?.id ?? 0}-${stage}-${synthMode}-${customVariant}`}
            src={resolvedSrc}
            alt={`${
              core ? fuseTripleName(head.name, body.name, core.name) : fuseSpeciesName(head.name, body.name)
            } fusion sprite`}
            crossOrigin={resolvedSrc.startsWith("data:") ? undefined : "anonymous"}
            onError={handleImageError}
            style={{
              filter: applyCssHue ? `hue-rotate(${shinyHue}deg)` : undefined,
              imageRendering: stage === "synth" && synthMode === "pixel" ? "pixelated" : undefined,
            }}
            className="w-full h-full object-contain drop-shadow-[0_0_28px_rgba(0,242,255,0.25)] group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-full rounded-2xl border border-dashed border-lab-accent/30 bg-white/[0.02] p-4 text-center">
            <Dna className="w-8 h-8 text-lab-accent animate-spin mb-2" />
            {!compact && (
              <span className="text-[10px] font-mono uppercase tracking-widest text-lab-accent">
                Synthesizing Fusion...
              </span>
            )}
          </div>
        )}
      </div>

      {!compact && (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
            stage === "custom"
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
              : stage === "autogen"
                ? "bg-lab-accent/10 text-lab-accent border-lab-accent/30"
                : "bg-violet-500/15 text-violet-200 border-violet-400/40"
          }`}
        >
          {stage === "synth" ? (
            <Wand2 className="w-3 h-3" />
          ) : (
            <Sparkles className="w-3 h-3" />
          )}
          {stage === "custom"
            ? customVariant
              ? `Custom Community Sprite · Alt ${customVariant.toUpperCase()}`
              : "Custom Community Sprite"
            : stage === "autogen"
              ? "Autogen Sprite"
              : core
                ? `Triple Fusion · ${SYNTH_MODE_LABELS[synthMode]}`
                : `Live Canvas · ${SYNTH_MODE_LABELS[synthMode]}`}
        </span>
      )}
    </div>
  );
}

const DEX_FILTER_OPTIONS: { id: DexFilter; label: string }[] = [
  { id: "all", label: "All 1,025" },
  { id: "if", label: "IF Vault" },
  { id: "legendary", label: "Legend" },
  { id: 1, label: "G1" },
  { id: 2, label: "G2" },
  { id: 3, label: "G3" },
  { id: 4, label: "G4" },
  { id: 5, label: "G5" },
  { id: 6, label: "G6" },
  { id: 7, label: "G7" },
  { id: 8, label: "G8" },
  { id: 9, label: "G9" },
];

function SpeciesSelector({
  label,
  roleHint,
  selected,
  locked,
  onToggleLock,
  onSelect,
}: {
  label: string;
  roleHint: string;
  selected: FusionSpecies;
  locked: boolean;
  onToggleLock: () => void;
  onSelect: (species: FusionSpecies) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dexFilter, setDexFilter] = useState<DexFilter>("all");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const basePool = FUSION_SPECIES.filter((s) => {
      if (dexFilter === "if") return s.ifId !== null;
      if (dexFilter === "legendary") return s.isLegendary || s.isMythical;
      if (typeof dexFilter === "number") return s.gen === dexFilter;
      return true;
    });

    const q = query.trim().toLowerCase().replace(/^#/, "");
    // Only cap unfiltered "all" at 100 for fast DOM rendering; specific Gen/IF/Legend filters show every species (up to 160 in a single gen)
    const maxItems = dexFilter === "all" && !q ? 100 : 180;
    if (!q) return basePool.slice(0, maxItems);

    return basePool
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          String(s.id) === q ||
          `gen ${s.gen}` === q ||
          `g${s.gen}` === q ||
          s.types.some((t) => t.includes(q))
      )
      .slice(0, maxItems);
  }, [query, dexFilter]);

  return (
    <div
      ref={containerRef}
      className="glass-card p-5 flex-1 w-full bg-white/[0.03] border-lab-accent/20 relative"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <p className="text-[10px] uppercase font-black tracking-widest text-lab-accent">
            {label}
          </p>
          <p className="text-[10px] text-lab-text-muted">{roleHint}</p>
        </div>
        <button
          type="button"
          onClick={onToggleLock}
          aria-label={locked ? `Unlock ${label}` : `Lock ${label}`}
          className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 border transition-all ${
            locked
              ? "bg-lab-accent text-lab-bg border-lab-accent"
              : "bg-white/5 text-lab-text-muted border-white/10 hover:border-lab-accent/40 hover:text-lab-text"
          }`}
        >
          {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
          {locked ? "Locked" : "Lock"}
        </button>
      </div>

      {/* Selector Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/5 border border-lab-border hover:border-lab-accent/50 transition-colors text-left mb-4"
      >
        <span className="flex items-center gap-2 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getBaseSpriteUrl(selected.id)}
            alt={selected.name}
            className="w-7 h-7 object-contain flex-shrink-0"
          />
          <span className="text-xs font-mono text-lab-text-muted">
            #{String(selected.id).padStart(4, "0")}
          </span>
          <span className="text-sm font-black text-lab-text truncate">
            {selected.name}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-lab-text-muted flex-shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute left-3 right-3 top-[116px] z-50 rounded-2xl bg-[#0d1117] border border-lab-accent/30 shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-lab-border flex items-center gap-2 bg-white/[0.03]">
            <Search className="w-4 h-4 text-lab-accent ml-1 flex-shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any 1–1025 Pokémon, #ID, or type..."
              autoFocus
              className="w-full bg-transparent text-xs font-bold text-lab-text placeholder:text-lab-text-muted/60 outline-none py-1.5"
            />
          </div>

          <div className="px-2 py-1.5 border-b border-white/5 flex flex-wrap gap-1 bg-white/[0.02]">
            {DEX_FILTER_OPTIONS.map((opt) => (
              <button
                key={String(opt.id)}
                type="button"
                onClick={() => setDexFilter(opt.id)}
                className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider transition-colors ${
                  dexFilter === opt.id
                    ? "bg-lab-accent text-lab-bg"
                    : "bg-white/5 text-lab-text-muted hover:text-lab-text"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="px-2 py-1 border-b border-white/5 flex items-center justify-between text-[9px] font-mono text-slate-400 bg-[#0d1117]">
            <span>Showing {filtered.length} Pokémon</span>
            <span>{dexFilter === "all" ? "Select G1–G9 or search #ID" : "Full filter loaded"}</span>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-white/[0.04]">
            {filtered.length === 0 ? (
              <p className="p-4 text-xs text-lab-text-muted text-center">
                No matching Pokémon in the 1,025 National Dex.
              </p>
            ) : (
              filtered.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelect(s);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-lab-accent/10 transition-colors ${
                    s.id === selected.id ? "bg-lab-accent/15" : ""
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getBaseSpriteUrl(s.id)}
                      alt={s.name}
                      loading="lazy"
                      className="w-6 h-6 object-contain flex-shrink-0"
                    />
                    <span className="text-[10px] font-mono text-lab-text-muted">
                      #{String(s.id).padStart(4, "0")}
                    </span>
                    <span className="text-xs font-bold text-lab-text truncate">
                      {s.name}
                    </span>
                    {s.ifId !== null && (
                      <span className="text-[8px] font-black uppercase px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex-shrink-0">
                        IF
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1 flex-shrink-0">
                    <span className="text-[9px] font-mono text-lab-text-muted mr-1">
                      G{s.gen}
                    </span>
                    {s.types.map((t) => (
                      <span
                        key={t}
                        className={`text-[8px] font-black uppercase text-white px-1.5 py-0.5 rounded bg-type-${t}`}
                      >
                        {t}
                      </span>
                    ))}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Selected Artwork & Types */}
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center flex-shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getBaseSpriteUrl(selected.id)}
            alt={`${selected.name} official artwork`}
            className="w-16 h-16 object-contain"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-black text-lg text-lab-text truncate">
              {selected.name}
            </p>
            {selected.ifId !== null && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                IF #{selected.ifId}
              </span>
            )}
          </div>
          <p className="text-[11px] text-lab-text-muted mb-2">
            Gen {selected.gen} · BST{" "}
            {selected.stats.hp +
              selected.stats.atk +
              selected.stats.def +
              selected.stats.spa +
              selected.stats.spd +
              selected.stats.spe}
          </p>
          <div className="flex gap-1.5 flex-wrap">
            {selected.types.map((t) => (
              <span
                key={t}
                className={`text-[9px] font-black uppercase text-white px-2.5 py-0.5 rounded bg-type-${t} border border-white/10`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const STAT_ROWS = [
  { key: "hp", label: "HP", colorClass: "bg-hp" },
  { key: "atk", label: "ATK", colorClass: "bg-atk" },
  { key: "def", label: "DEF", colorClass: "bg-def" },
  { key: "spa", label: "SP.ATK", colorClass: "bg-spa" },
  { key: "spd", label: "SP.DEF", colorClass: "bg-spd" },
  { key: "spe", label: "SPEED", colorClass: "bg-spe" },
] as const;

const RANDOM_SCOPE_OPTIONS: { id: RandomScope; label: string }[] = [
  { id: "all", label: "All Gens" },
  { id: "if", label: "IF Vault" },
  { id: "gen9", label: "Gen 9" },
  { id: "legendary", label: "Legendaries" },
];

export default function FusionGeneratorPage() {
  const { team: savedTeam } = useLab();
  const [headId, setHeadId] = useState<number>(DEFAULT_HEAD_ID);
  const [bodyId, setBodyId] = useState<number>(DEFAULT_BODY_ID);
  const [coreId, setCoreId] = useState<number>(DEFAULT_CORE_ID);
  const [tripleMode, setTripleMode] = useState<boolean>(false);

  const [lockHead, setLockHead] = useState(false);
  const [lockBody, setLockBody] = useState(false);
  const [lockCore, setLockCore] = useState(false);

  const [synthMode, setSynthMode] = useState<SynthMode>("anime");
  const [preferSynth, setPreferSynth] = useState(false);
  const [customVariant, setCustomVariant] = useState<SpriteVariant>("");
  const [availableVariants, setAvailableVariants] = useState<SpriteVariant[]>([""]);
  const [shinyMode, setShinyMode] = useState<ShinyMode>("none");
  const [adjust, setAdjust] = useState<AnatomyAdjustments>(DEFAULT_ANATOMY_ADJUST);

  const [activeStage, setActiveStage] = useState<SpriteStage>("custom");
  const [randomScope, setRandomScope] = useState<RandomScope>("all");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [batchFusions, setBatchFusions] = useState<BatchFusionItem[]>(() =>
    buildDeterministicBatch()
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [activeSpriteUrl, setActiveSpriteUrl] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const head = useMemo(() => getSpeciesById(headId) ?? FUSION_SPECIES[0], [headId]);
  const body = useMemo(() => getSpeciesById(bodyId) ?? FUSION_SPECIES[5], [bodyId]);
  const coreSpecies = useMemo(() => getSpeciesById(coreId) ?? FUSION_SPECIES[1007] ?? FUSION_SPECIES[149], [coreId]);
  const activeCore = tripleMode ? coreSpecies : null;

  const vaultAvailable = useMemo(
    () => !tripleMode && hasOfficialIfFusion(head, body),
    [tripleMode, head, body]
  );

  // Probe alternate Infinite Fusion custom variants (a, b, c) when in 2-way Vault mode
  useEffect(() => {
    if (tripleMode || !head.ifId || !body.ifId) {
      let active = true;
      queueMicrotask(() => {
        if (active) {
          setAvailableVariants([""]);
          setCustomVariant("");
        }
      });
      return () => {
        active = false;
      };
    }

    let active = true;
    probeCustomVariants(head.ifId, body.ifId).then((variants) => {
      if (!active) return;
      setAvailableVariants(variants);
      setCustomVariant("");
    });
    return () => {
      active = false;
    };
  }, [tripleMode, head.ifId, body.ifId]);

  const shinyHue = useMemo(
    () => computeShinyHueShift(head.id, body.id, shinyMode),
    [head.id, body.id, shinyMode]
  );

  const fusedName = useMemo(
    () =>
      activeCore
        ? fuseTripleName(head.name, body.name, activeCore.name)
        : fuseSpeciesName(head.name, body.name),
    [head.name, body.name, activeCore]
  );

  const fusedTypes = useMemo(
    () =>
      activeCore
        ? computeTripleTypes(head.types, body.types, activeCore.types)
        : computeFusedTypes(head.types, body.types),
    [head.types, body.types, activeCore]
  );

  const fusedStats = useMemo(
    () =>
      activeCore
        ? computeTripleStats(head, body, activeCore)
        : computeFusedStats(head, body),
    [head, body, activeCore]
  );

  const battleRole = useMemo(() => computeBattleRole(fusedStats), [fusedStats]);
  const matchups = useMemo(() => computeDefensiveMatchups(fusedTypes), [fusedTypes]);
  const abilities = useMemo(
    () =>
      activeCore
        ? computeTripleAbilities(head, body, activeCore)
        : computeCombinedAbilities(head, body),
    [head, body, activeCore]
  );

  const reverseName = useMemo(() => fuseSpeciesName(body.name, head.name), [head.name, body.name]);
  const reverseTypes = useMemo(() => computeFusedTypes(body.types, head.types), [head.types, body.types]);
  const reverseStats = useMemo(() => computeFusedStats(body, head), [head, body]);

  const recordHistory = useCallback(
    (nextHead: FusionSpecies, nextBody: FusionSpecies, nextCore?: FusionSpecies) => {
      const entry: HistoryEntry = {
        headId: nextHead.id,
        bodyId: nextBody.id,
        coreId: nextCore?.id,
        name: nextCore
          ? fuseTripleName(nextHead.name, nextBody.name, nextCore.name)
          : fuseSpeciesName(nextHead.name, nextBody.name),
        types: nextCore
          ? computeTripleTypes(nextHead.types, nextBody.types, nextCore.types)
          : computeFusedTypes(nextHead.types, nextBody.types),
        bst: nextCore
          ? computeTripleStats(nextHead, nextBody, nextCore).bst
          : computeFusedStats(nextHead, nextBody).bst,
      };
      setHistory((prev) => {
        const deduped = prev.filter(
          (h) =>
            !(
              h.headId === entry.headId &&
              h.bodyId === entry.bodyId &&
              h.coreId === entry.coreId
            )
        );
        const next = [entry, ...deduped].slice(0, 6);
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  // Hydrate URL params (#head=&body=&core= or ?head=&body=&core=) & localStorage history after mount
  useEffect(() => {
    let active = true;
    const applyParams = () => {
      if (!active) return;
      const hashStr = window.location.hash.replace(/^#/, "");
      const searchStr = window.location.search.replace(/^\?/, "");
      const params = new URLSearchParams(hashStr || searchStr);
      const qHead = Number(params.get("head"));
      const qBody = Number(params.get("body"));
      const qCore = Number(params.get("core"));
      if (getSpeciesById(qHead) && getSpeciesById(qBody)) {
        setHeadId(qHead);
        setBodyId(qBody);
      }
      if (getSpeciesById(qCore)) {
        setCoreId(qCore);
        setTripleMode(true);
      }
      const qMode = params.get("mode") as SynthMode | null;
      if (qMode && qMode in SYNTH_MODE_LABELS) {
        setSynthMode(qMode);
      }
      const hx = Number(params.get("hx") ?? 0);
      const hy = Number(params.get("hy") ?? 0);
      const hs = Number(params.get("hs") ?? 100);
      const flipHead = params.get("flip") === "1";
      const invertPalette = params.get("inv") === "1";
      if (hx || hy || (hs && hs !== 100) || flipHead || invertPalette) {
        setAdjust({
          hx: Number.isFinite(hx) ? Math.max(-36, Math.min(36, hx)) : 0,
          hy: Number.isFinite(hy) ? Math.max(-36, Math.min(36, hy)) : 0,
          hs: Number.isFinite(hs) ? Math.max(70, Math.min(140, hs)) : 100,
          flipHead,
          invertPalette,
        });
      }
    };
    queueMicrotask(() => {
      applyParams();
      try {
        const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setHistory(
              parsed.filter(
                (item): item is HistoryEntry =>
                  typeof item?.headId === "number" &&
                  typeof item?.bodyId === "number" &&
                  typeof item?.name === "string"
              )
            );
          }
        }
      } catch {
        // Ignore malformed local history
      }
    });
    window.addEventListener("hashchange", applyParams);
    return () => {
      active = false;
      window.removeEventListener("hashchange", applyParams);
    };
  }, []);

  const applyFusion = useCallback(
    (nextHeadId: number, nextBodyId: number, nextCoreId?: number) => {
      const h = getSpeciesById(nextHeadId);
      const b = getSpeciesById(nextBodyId);
      if (!h || !b) return;
      const c = nextCoreId ? getSpeciesById(nextCoreId) : tripleMode ? coreSpecies : undefined;
      setHeadId(h.id);
      setBodyId(b.id);
      if (nextCoreId && c) {
        setCoreId(c.id);
        setTripleMode(true);
      }
      if (typeof window !== "undefined") {
        const query = c && (tripleMode || nextCoreId)
          ? `?head=${h.id}&body=${b.id}&core=${c.id}`
          : `?head=${h.id}&body=${b.id}`;
        try {
          window.history.replaceState(null, "", query);
        } catch {
          // Ignore history API restrictions
        }
      }
      recordHistory(h, b, tripleMode || nextCoreId ? c : undefined);
    },
    [recordHistory, tripleMode, coreSpecies]
  );

  const handleRandomize = () => {
    const nextHeadId = lockHead
      ? head.id
      : pickRandomId(randomScope, lockBody ? [body.id] : []);
    const nextBodyId = lockBody
      ? body.id
      : pickRandomId(randomScope, [nextHeadId]);
    const nextCoreId = tripleMode
      ? lockCore
        ? coreSpecies.id
        : pickRandomId(randomScope, [nextHeadId, nextBodyId])
      : undefined;

    applyFusion(nextHeadId, nextBodyId, nextCoreId);
  };

  const handleSwap = () => {
    trackEvent("reverse_fusion", { head: body.id, body: head.id });
    applyFusion(body.id, head.id);
  };

  const handleCopyShareLink = async () => {
    const params = new URLSearchParams();
    params.set("head", String(head.id));
    params.set("body", String(body.id));
    if (activeCore) params.set("core", String(activeCore.id));
    if (synthMode !== "anime") params.set("mode", synthMode);
    if (adjust.hx !== 0) params.set("hx", String(adjust.hx));
    if (adjust.hy !== 0) params.set("hy", String(adjust.hy));
    if (adjust.hs !== 100) params.set("hs", String(adjust.hs));
    if (adjust.flipHead) params.set("flip", "1");
    if (adjust.invertPalette) params.set("inv", "1");
    const query = `?${params.toString()}`;
    const url = `${window.location.origin}/tools/fusion-generator${query}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.history.replaceState(null, "", query);
    }
  };

  const handleDownloadCard = async () => {
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 440;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, 800, 440);
      grad.addColorStop(0, "#0a0c10");
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 440);

      ctx.strokeStyle = "rgba(0, 242, 255, 0.35)";
      ctx.lineWidth = 3;
      ctx.strokeRect(16, 16, 768, 408);

      if (activeSpriteUrl) {
        const img = new window.Image();
        if (!activeSpriteUrl.startsWith("data:")) {
          img.crossOrigin = "anonymous";
        }
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = activeSpriteUrl;
        });
        if (img.complete && img.naturalWidth > 0) {
          ctx.save();
          if (activeStage !== "synth" && shinyHue !== 0) {
            ctx.filter = `hue-rotate(${shinyHue}deg)`;
          }
          ctx.drawImage(img, 56, 86, 260, 260);
          ctx.restore();
        }
      }

      const idTag = activeCore
        ? `TRIPLE #${head.id}×#${body.id}×#${activeCore.id}`
        : head.ifId && body.ifId
          ? `DEX #${head.id}×#${body.id} · IF #${head.ifId}.${body.ifId}${customVariant}`
          : `DEX #${head.id} × #${body.id} · GEN ${head.gen}/${body.gen}`;

      const parentsLabel = activeCore
        ? `${head.name} + ${body.name} + ${activeCore.name}`
        : `${head.name} + ${body.name}`;

      ctx.fillStyle = "#00f2ff";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(`${idTag} // ${parentsLabel.toUpperCase()}`, 348, 74);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 42px sans-serif";
      ctx.fillText(fusedName, 348, 124);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(
        `${fusedTypes.map((t) => t.toUpperCase()).join(" / ")}  |  Tier ${fusedStats.tier} (BST ${fusedStats.bst})  |  ${battleRole}`,
        348,
        158
      );

      const statLabels = [
        ["HP", fusedStats.hp, "#ff3e3e"],
        ["ATK", fusedStats.atk, "#ff9a3e"],
        ["DEF", fusedStats.def, "#ffd83e"],
        ["SPA", fusedStats.spa, "#3e9aff"],
        ["SPD", fusedStats.spd, "#3eff9a"],
        ["SPE", fusedStats.spe, "#ff3ea5"],
      ] as const;

      statLabels.forEach(([lbl, val, color], idx) => {
        const y = 202 + idx * 32;
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "bold 13px monospace";
        ctx.fillText(`${lbl.padEnd(4, " ")} ${String(val).padStart(3, " ")}`, 348, y);
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(435, y - 11, 300, 12);
        ctx.fillStyle = color;
        ctx.fillRect(435, y - 11, Math.min(300, (val / 255) * 300), 12);
      });

      ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
      ctx.font = "12px monospace";
      ctx.fillText("randompokemongenerator.info/tools/fusion-generator", 348, 404);

      const link = document.createElement("a");
      link.download = `${fusedName.toLowerCase()}-${head.id}-${body.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setExporting(false);
    }
  };

  // Match any 2 (or 3) saved Lab Team Pokémon across all 1,025 species
  const labTeamMatched = useMemo(
    () =>
      savedTeam
        .map((p) => getSpeciesById(p.id) ?? findSpeciesByName(p.name))
        .filter((s): s is FusionSpecies => Boolean(s)),
    [savedTeam]
  );

  const showSynthControls = tripleMode || !vaultAvailable || preferSynth || activeStage === "synth";

  return (
    <div className="w-full pb-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <section className="relative py-12 md:py-16 overflow-hidden">
        <div className="container mx-auto px-6 relative z-10 flex flex-col items-center text-center">
          <Link
            href="/tools"
            prefetch={false}
            className="group flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-lab-text-muted hover:text-lab-accent transition-colors mb-6"
          >
            <Terminal className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            Back to Tools
          </Link>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-5">
            <Zap className="w-3.5 h-3.5 text-lab-accent animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
              All 1,025 Pokémon · Gen 1–9 · 2-Way &amp; 3-Way Triple Fusions
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase mb-4 italic">
            Pokémon <span className="text-lab-accent text-glow">Fusion Generator</span>
          </h1>

          <p className="text-lab-text-muted font-medium text-base md:text-lg max-w-2xl leading-relaxed">
            Fuse any 2 or 3 Pokémon from Kanto (#1) to Paldea (#1025) with Infinite Fusion custom variants, Pixel K-Means fusion synthesis, Shiny mode, and 6-at-once multi-generation batch rolling.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-6xl space-y-10">
        {/* Fusion Mode Switcher: 2-Way vs 3-Way Triple Fusion */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex rounded-2xl bg-white/5 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setTripleMode(false)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors ${
                !tripleMode
                  ? "bg-lab-accent text-lab-bg"
                  : "text-slate-300 hover:text-lab-text"
              }`}
            >
              <Dna className="w-3.5 h-3.5" />
              2-Pokémon Fusion
            </button>
            <button
              type="button"
              onClick={() => setTripleMode(true)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors ${
                tripleMode
                  ? "bg-violet-400 text-lab-bg"
                  : "text-slate-300 hover:text-lab-text"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              3-Pokémon Triple Fusion
            </button>
          </div>
        </div>

        {/* Iconic Presets & Lab Team Quick Action */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {ICONIC_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setTripleMode(false);
                applyFusion(preset.headId, preset.bodyId);
              }}
              className={`px-3.5 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                !tripleMode && head.id === preset.headId && body.id === preset.bodyId
                  ? "bg-lab-accent text-lab-bg border-lab-accent font-black"
                  : "bg-white/5 text-lab-text-muted border-white/10 hover:border-lab-accent/40 hover:text-lab-text"
              }`}
            >
              {preset.label}
            </button>
          ))}
          {labTeamMatched.length >= 2 && (
            <button
              type="button"
              onClick={() =>
                labTeamMatched.length >= 3
                  ? applyFusion(labTeamMatched[0].id, labTeamMatched[1].id, labTeamMatched[2].id)
                  : applyFusion(labTeamMatched[0].id, labTeamMatched[1].id)
              }
              className="px-3.5 py-2 rounded-xl text-[11px] font-black border border-emerald-400/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition-all"
            >
              Lab Team:{" "}
              {labTeamMatched.length >= 3
                ? `${labTeamMatched[0].name} × ${labTeamMatched[1].name} × ${labTeamMatched[2].name}`
                : `${labTeamMatched[0].name} × ${labTeamMatched[1].name}`}
            </button>
          )}
        </div>

        {/* Selectors & Controls */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
            <SpeciesSelector
              label="Head Pokémon"
              roleHint={
                tripleMode
                  ? "Governs Primary Type, Head Shape, HP, Sp. Atk & Sp. Def"
                  : "Governs Primary Type, Palette, HP, Sp. Atk & Sp. Def"
              }
              selected={head}
              locked={lockHead}
              onToggleLock={() => setLockHead((v) => !v)}
              onSelect={(s) => applyFusion(s.id, body.id)}
            />

            <div className="flex flex-col items-center justify-center gap-2.5 py-1">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap Head and Body Pokémon"
                className="p-3.5 rounded-2xl bg-white/5 border border-lab-border text-lab-accent hover:bg-lab-accent hover:text-lab-bg transition-all active:scale-95"
                title="Swap Head & Body"
              >
                <ArrowLeftRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-lab-accent text-lab-bg font-black rounded-2xl hover:shadow-[0_0_30px_rgba(0,242,255,0.4)] transition-all active:scale-95 text-xs uppercase tracking-[0.15em]"
              >
                <RefreshCw className="w-4 h-4" />
                {tripleMode ? "Triple Random" : "Fuse Random"}
              </button>

              <div className="flex flex-wrap justify-center gap-1 max-w-[190px]">
                {RANDOM_SCOPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRandomScope(opt.id)}
                    className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border transition-colors ${
                      randomScope === opt.id
                        ? "bg-lab-accent/20 text-lab-accent border-lab-accent/50"
                        : "bg-white/5 text-lab-text-muted border-white/10 hover:text-lab-text"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <SpeciesSelector
              label="Body Pokémon"
              roleHint="Governs Secondary Type, Body Silhouette, Atk, Def & Speed"
              selected={body}
              locked={lockBody}
              onToggleLock={() => setLockBody((v) => !v)}
              onSelect={(s) => applyFusion(head.id, s.id)}
            />
          </div>

          {tripleMode && (
            <div className="max-w-xl mx-auto">
              <SpeciesSelector
                label="Core / Palette Donor (3rd Pokémon)"
                roleHint="Governs Unified Color Palette, Triple Stat Synergy & Ability Pool"
                selected={coreSpecies}
                locked={lockCore}
                onToggleLock={() => setLockCore((v) => !v)}
                onSelect={(s) => {
                  setCoreId(s.id);
                  recordHistory(head, body, s);
                }}
              />
            </div>
          )}
        </div>

        {/* Primary Fusion Output Card */}
        <div
          ref={stageRef}
          className="scroll-mt-24 glass-card p-6 md:p-10 relative overflow-hidden bg-gradient-to-br from-lab-accent/[0.06] to-transparent border-lab-accent/30 shadow-[0_0_60px_rgba(0,242,255,0.12)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-lab-accent">
              <Dna className="w-4 h-4" />
              <span>
                {activeCore
                  ? `Triple Dex #${head.id} × #${body.id} × #${activeCore.id}`
                  : `Dex #${head.id} × #${body.id}${head.ifId && body.ifId ? ` · IF #${head.ifId}.${body.ifId}${customVariant}` : ""}`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-[11px] font-bold text-lab-text hover:border-lab-accent/50 transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-lab-accent" />
                    Share Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadCard}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lab-accent/10 border border-lab-accent/30 text-[11px] font-bold text-lab-accent hover:bg-lab-accent hover:text-lab-bg transition-colors disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {exporting ? "Exporting..." : "Save PNG"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left: Sprite & Identity */}
            <div className="lg:col-span-5 flex flex-col items-center text-center">
              <FusionSprite
                key={`${head.id}-${body.id}-${activeCore?.id ?? 0}-${synthMode}-${preferSynth}-${customVariant}-${shinyHue}-${adjust.hx}-${adjust.hy}-${adjust.hs}-${adjust.flipHead}-${adjust.invertPalette}`}
                head={head}
                body={body}
                core={activeCore}
                synthMode={synthMode}
                preferSynth={preferSynth}
                customVariant={customVariant}
                shinyHue={shinyHue}
                adjust={adjust}
                sizeClass="w-56 h-56 md:w-64 md:h-64"
                onResolvedUrl={setActiveSpriteUrl}
                onStageChange={setActiveStage}
              />

              {/* Renderer Engine, Variant & Shiny Controls */}
              <div className="mt-4 flex flex-col items-center gap-2.5 w-full">
                {vaultAvailable && (
                  <div className="inline-flex rounded-xl bg-white/5 p-1 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setPreferSynth(false)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
                        !preferSynth
                          ? "bg-lab-accent text-lab-bg"
                          : "text-lab-text-muted hover:text-lab-text"
                      }`}
                    >
                      Vault Sprite
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreferSynth(true)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
                        preferSynth
                          ? "bg-violet-400 text-lab-bg"
                          : "text-lab-text-muted hover:text-lab-text"
                      }`}
                    >
                      Live Canvas Synth
                    </button>
                  </div>
                )}

                {/* Alternate Custom Sprite Variants (Main / Alt A / B / C) */}
                {activeStage === "custom" && availableVariants.length > 1 && !preferSynth && !tripleMode && (
                  <div className="inline-flex flex-wrap justify-center gap-1 rounded-xl bg-emerald-500/5 p-1 border border-emerald-500/20">
                    {availableVariants.map((variant) => (
                      <button
                        key={variant || "main"}
                        type="button"
                        onClick={() => setCustomVariant(variant)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
                          customVariant === variant
                            ? "bg-emerald-400 text-lab-bg"
                            : "text-emerald-200/80 hover:text-emerald-100"
                        }`}
                      >
                        {variant === "" ? "Main" : `Alt ${variant.toUpperCase()}`}
                      </button>
                    ))}
                  </div>
                )}

                {showSynthControls && (
                  <>
                    <div className="inline-flex flex-wrap justify-center gap-1 rounded-xl bg-white/[0.03] p-1 border border-white/10">
                      {(["anime", "pixel", "palette", "hybrid"] as SynthMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setSynthMode(mode)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                            synthMode === mode
                              ? "bg-violet-500/30 text-violet-100 border border-violet-400/50"
                              : "text-lab-text-muted hover:text-lab-text"
                          }`}
                        >
                          {SYNTH_MODE_LABELS[mode]}
                        </button>
                      ))}
                    </div>

                    {/* Precision Anatomy Tuner (Nudge, Scale, Flip & Palette Swap) */}
                    <div className="w-full max-w-xs rounded-xl bg-white/[0.03] border border-white/10 p-2.5 space-y-2 text-[10px]">
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <span className="font-black uppercase tracking-wider text-lab-accent">
                          Anatomy Tuner
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setAdjust((a) => ({ ...a, flipHead: !a.flipHead }))}
                            className={`px-2 py-0.5 rounded font-bold border ${
                              adjust.flipHead
                                ? "bg-lab-accent/20 border-lab-accent/50 text-lab-accent"
                                : "bg-white/5 border-white/10 text-slate-300"
                            }`}
                          >
                            Flip Head
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setAdjust((a) => ({ ...a, invertPalette: !a.invertPalette }))
                            }
                            className={`px-2 py-0.5 rounded font-bold border ${
                              adjust.invertPalette
                                ? "bg-violet-500/25 border-violet-400/50 text-violet-200"
                                : "bg-white/5 border-white/10 text-slate-300"
                            }`}
                          >
                            {adjust.invertPalette ? "Head→Body Colors" : "Body→Head Colors"}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Move head left"
                            onClick={() =>
                              setAdjust((a) => ({ ...a, hx: Math.max(-36, a.hx - 6) }))
                            }
                            className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 font-bold"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            aria-label="Move head up"
                            onClick={() =>
                              setAdjust((a) => ({ ...a, hy: Math.max(-36, a.hy - 6) }))
                            }
                            className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 font-bold"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label="Move head down"
                            onClick={() =>
                              setAdjust((a) => ({ ...a, hy: Math.min(36, a.hy + 6) }))
                            }
                            className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 font-bold"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            aria-label="Move head right"
                            onClick={() =>
                              setAdjust((a) => ({ ...a, hx: Math.min(36, a.hx + 6) }))
                            }
                            className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 font-bold"
                          >
                            →
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Shrink head"
                            onClick={() =>
                              setAdjust((a) => ({ ...a, hs: Math.max(70, a.hs - 10) }))
                            }
                            className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 font-bold"
                          >
                            −
                          </button>
                          <span className="font-mono text-slate-300 w-9 text-center">
                            {adjust.hs}%
                          </span>
                          <button
                            type="button"
                            aria-label="Enlarge head"
                            onClick={() =>
                              setAdjust((a) => ({ ...a, hs: Math.min(140, a.hs + 10) }))
                            }
                            className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 font-bold"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => setAdjust(DEFAULT_ANATOMY_ADJUST)}
                            className="px-1.5 py-1 rounded text-slate-400 hover:text-lab-accent"
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Shiny Fusion Selector */}
                <div className="inline-flex flex-wrap justify-center gap-1 rounded-xl bg-white/[0.03] p-1 border border-white/10">
                  {(["none", "head", "body", "both"] as ShinyMode[]).map((sm) => (
                    <button
                      key={sm}
                      type="button"
                      onClick={() => setShinyMode(sm)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                        shinyMode === sm
                          ? "bg-amber-400/25 text-amber-200 border border-amber-400/50"
                          : "text-lab-text-muted hover:text-lab-text"
                      }`}
                    >
                      {sm === "none" ? "Normal" : `★ ${SHINY_MODE_LABELS[sm]}`}
                    </button>
                  ))}
                </div>
              </div>

              <h2 className="text-4xl md:text-5xl font-black mt-5 mb-3 text-lab-text tracking-tighter italic text-glow">
                {fusedName}
              </h2>

              <div className="flex gap-2.5 justify-center mb-4">
                {fusedTypes.map((t) => (
                  <span
                    key={t}
                    className={`text-xs font-black uppercase text-white px-4 py-1.5 rounded-lg bg-type-${t} shadow-lg border border-white/20`}
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-2 text-[11px]">
                <span className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 font-mono text-lab-text">
                  BST <strong>{fusedStats.bst}</strong>
                </span>
                <span className="px-3 py-1 rounded-lg bg-lab-accent/10 border border-lab-accent/30 font-black text-lab-accent">
                  Tier {fusedStats.tier}
                </span>
                <span
                  className={`px-3 py-1 rounded-lg border font-mono ${
                    fusedStats.deltaFromAverage >= 0
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                  }`}
                >
                  {fusedStats.deltaFromAverage >= 0 ? "+" : ""}
                  {fusedStats.deltaFromAverage} vs avg
                </span>
                <span className="px-3 py-1 rounded-lg bg-violet-500/10 border border-violet-400/30 font-bold text-violet-200">
                  {battleRole}
                </span>
              </div>
            </div>

            {/* Right: Stats + Abilities + Reverse Preview */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
                <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-lab-accent">
                    {activeCore ? "Triple Synergy Base Stats (+4%)" : "Weighted Fusion Base Stats"}
                  </h3>
                  <span className="text-[10px] font-mono text-lab-text-muted">
                    {head.name} ({fusedStats.headBst}) + {body.name} ({fusedStats.bodyBst})
                    {activeCore ? ` + ${activeCore.name}` : ""}
                  </span>
                </div>
                <div className="space-y-3">
                  {STAT_ROWS.map(({ key, label, colorClass }) => {
                    const value = fusedStats[key];
                    const pct = Math.min(100, Math.round((value / 255) * 100));
                    return (
                      <div key={key} className="grid grid-cols-12 items-center gap-3">
                        <span className="col-span-3 sm:col-span-2 text-[10px] font-black uppercase tracking-wider text-lab-text-muted">
                          {label}
                        </span>
                        <span className="col-span-2 sm:col-span-1 text-right font-mono text-xs font-black text-lab-text">
                          {value}
                        </span>
                        <div className="col-span-7 sm:col-span-9 h-2 rounded-full bg-white/5 overflow-hidden border border-white/5">
                          <div
                            className={`h-full rounded-full stat-bar-fill ${colorClass}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Abilities */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
                <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-lab-accent mb-3">
                  Combined Ability Pool
                </h3>
                <div className="flex flex-wrap gap-2">
                  {abilities.standard.map((ab) => (
                    <span
                      key={ab}
                      className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-lab-text"
                    >
                      {ab}
                    </span>
                  ))}
                  {abilities.hidden.map((ab) => (
                    <span
                      key={ab}
                      className="px-3 py-1 rounded-lg bg-lab-accent/10 border border-lab-accent/30 text-xs font-bold text-lab-accent"
                    >
                      {ab} (Hidden)
                    </span>
                  ))}
                </div>
              </div>

              {/* Reverse Fusion Preview */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <FusionSprite
                    key={`rev-${body.id}-${head.id}-${synthMode}-${preferSynth}-${shinyHue}`}
                    head={body}
                    body={head}
                    synthMode={synthMode}
                    preferSynth={preferSynth}
                    shinyHue={shinyHue}
                    sizeClass="w-16 h-16"
                    compact
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-widest text-lab-text-muted">
                      Reverse Fusion ({body.name} + {head.name})
                    </p>
                    <p className="text-lg font-black text-lab-text truncate">
                      {reverseName}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {reverseTypes.map((t) => (
                        <span
                          key={t}
                          className={`text-[9px] font-black uppercase text-white px-2 py-0.5 rounded bg-type-${t}`}
                        >
                          {t}
                        </span>
                      ))}
                      <span className="text-[10px] font-mono text-lab-text-muted">
                        BST {reverseStats.bst}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSwap}
                  className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-wider text-lab-accent hover:bg-lab-accent hover:text-lab-bg transition-colors flex-shrink-0"
                >
                  Use Reverse
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Fusion Batch Lab (6-at-Once Generator) */}
        <section className="glass-card p-6 md:p-8 border-lab-accent/25">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-lab-accent flex items-center gap-2">
                <Grid2x2 className="w-3.5 h-3.5" /> Batch Multi-Fusion Lab
              </p>
              <h2 className="text-xl md:text-2xl font-black text-lab-text tracking-tight">
                Generate 6 Multi-Generation Fusions at Once
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBatchFusions(buildBatchPairs(randomScope))}
                className="lab-button lab-button-primary px-4 py-2.5 text-xs uppercase tracking-wider"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Roll 6 Multi-Gen Fusions</span>
              </button>
              <button
                type="button"
                onClick={() => setBatchFusions(buildBatchPairs(randomScope, head))}
                className="lab-button lab-button-outline px-4 py-2.5 text-xs uppercase tracking-wider"
              >
                <Dna className="w-3.5 h-3.5" />
                <span>Fuse {head.name} × 6 Partners</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {batchFusions.map((item) => (
              <button
                key={`batch-${item.head.id}-${item.body.id}`}
                type="button"
                onClick={() => {
                  setTripleMode(false);
                  applyFusion(item.head.id, item.body.id);
                  stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="glass-card glass-card-hover p-4 flex flex-col items-center text-center border-white/10"
              >
                <FusionSprite
                  key={`b-${item.head.id}-${item.body.id}-${synthMode}`}
                  head={item.head}
                  body={item.body}
                  synthMode={synthMode}
                  preferSynth={false}
                  sizeClass="w-28 h-28"
                  compact
                />
                <span className="text-sm font-black text-lab-text mt-2 truncate w-full">
                  {item.name}
                </span>
                <span className="text-[10px] text-slate-300 truncate w-full mb-2">
                  {item.head.name} × {item.body.name}
                </span>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {item.types.map((t) => (
                    <span
                      key={t}
                      className={`text-[8px] font-black uppercase text-white px-2 py-0.5 rounded bg-type-${t}`}
                    >
                      {t}
                    </span>
                  ))}
                  <span className="text-[10px] font-mono text-lab-accent ml-1">
                    {item.tier} · {item.bst}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Defensive Type Matchups */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-6 border-white/10">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-rose-300 mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              Defensive Weaknesses
            </h3>
            <div className="space-y-4">
              {matchups.quadWeak.length > 0 && (
                <div>
                  <p className="text-[10px] font-mono uppercase text-rose-300/80 mb-2">
                    4× Super Weak
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchups.quadWeak.map((t) => (
                      <span
                        key={t}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t} ring-2 ring-rose-400/70`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-[10px] font-mono uppercase text-lab-text-muted mb-2">
                  2× Weak
                </p>
                {matchups.weak.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {matchups.weak.map((t) => (
                      <span
                        key={t}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-lab-text-muted italic">No 2× weaknesses</p>
                )}
              </div>
            </div>
          </div>

          <div className="glass-card p-6 border-white/10">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-300 mb-4 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              Resistances &amp; Immunities
            </h3>
            <div className="space-y-4">
              {matchups.immune.length > 0 && (
                <div>
                  <p className="text-[10px] font-mono uppercase text-lab-accent mb-2">
                    0× Immune
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchups.immune.map((t) => (
                      <span
                        key={t}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t} ring-2 ring-lab-accent/70`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {matchups.quadResist.length > 0 && (
                <div>
                  <p className="text-[10px] font-mono uppercase text-emerald-300/80 mb-2">
                    ¼× Quad Resist
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchups.quadResist.map((t) => (
                      <span
                        key={t}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t} ring-2 ring-emerald-400/60`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-[10px] font-mono uppercase text-lab-text-muted mb-2">
                  ½× Resist
                </p>
                {matchups.resist.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {matchups.resist.map((t) => (
                      <span
                        key={t}
                        className={`text-[10px] font-black uppercase text-white px-2.5 py-1 rounded bg-type-${t}`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-lab-text-muted italic">No ½× resistances</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Clickable Persistent History */}
        {history.length > 0 && (
          <div className="pt-8 border-t border-lab-border">
            <div className="flex items-center gap-3 mb-6">
              <History className="w-4 h-4 text-lab-accent" />
              <h3 className="font-black text-lab-text-muted text-[10px] uppercase tracking-[0.3em]">
                Previous Extractions (Click to Load)
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {history.map((h) => (
                <button
                  key={`${h.headId}-${h.bodyId}-${h.coreId ?? 0}`}
                  type="button"
                  onClick={() => applyFusion(h.headId, h.bodyId, h.coreId)}
                  className="glass-card glass-card-hover p-4 text-center border-white/10 flex flex-col items-center"
                >
                  <div className="flex gap-2 justify-center mb-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getBaseSpriteUrl(h.headId)}
                      alt=""
                      className="w-9 h-9 object-contain"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getBaseSpriteUrl(h.bodyId)}
                      alt=""
                      className="w-9 h-9 object-contain"
                    />
                  </div>
                  <p className="font-black text-lab-text text-xs tracking-tight mb-1 truncate w-full">
                    {h.name}
                  </p>
                  <p className="text-[10px] font-mono text-lab-text-muted mb-2">
                    BST {h.bst}
                  </p>
                  <div className="flex gap-1 justify-center">
                    {h.types.map((t) => (
                      <div key={t} className={`w-2.5 h-2.5 rounded-full bg-type-${t}`} />
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* AEO / GEO Reference Guide & Internal Links */}
        <section className="glass-card p-6 md:p-8 border-white/10 space-y-6">
          <div>
            <h2 className="text-xl md:text-2xl font-black text-lab-text uppercase tracking-tight mb-3">
              How the All-1,025 Pokémon Fusion Engine Works
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              This fusion generator supports all 1,025 National Pokédex species (1,050,625 two-way and over 1 billion three-way combinations) across Generations 1–9. Pairs in Infinite Fusion load hand-crafted custom sprites (plus alternate community variants A/B/C) and autogen fallbacks from our R2 sprite vault, while cross-generation Gen 5–9 pairs and 3-way Triple Fusions synthesize live using our 5-cluster K-Means Pixel Fusion &amp; HD Canvas engine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-300">
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
              <h3 className="font-black text-xs uppercase tracking-wider text-lab-accent mb-2">
                Weighted Stats &amp; Type Inheritance
              </h3>
              <p>
                In 2-way fusion, the Head Pokémon sets the primary type and accounts for 2/3 of HP, Sp. Atk, and Sp. Def, while Body sets the secondary type and governs 2/3 of Attack, Defense, and Speed. In 3-way Triple Fusion, the 3rd Core Pokémon donates the unified color palette and balances all 6 base stats with a +4% synergy boost.
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
              <h3 className="font-black text-xs uppercase tracking-wider text-lab-accent mb-2">
                Explore Curated Hubs &amp; Tools
              </h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <Link href="/fusions" prefetch={false} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-lab-accent hover:border-lab-accent">
                  Fusion Encyclopedia
                </Link>
                <Link href="/types" prefetch={false} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:border-lab-accent">
                  All 18 Type Hubs
                </Link>
                <Link href="/generations" prefetch={false} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:border-lab-accent">
                  Gen 1–9 Regions
                </Link>
                <Link href="/tools/type-weakness" prefetch={false} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:border-lab-accent">
                  Type Weakness Chart
                </Link>
                <Link href="/tools/team-planner" prefetch={false} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:border-lab-accent">
                  Team Planner
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
