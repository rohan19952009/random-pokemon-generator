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
} from "lucide-react";
import Link from "next/link";
import { useLab } from "@/context/LabContext";
import {
  FUSION_SPECIES,
  ICONIC_PRESETS,
  computeCombinedAbilities,
  computeDefensiveMatchups,
  computeFusedStats,
  computeFusedTypes,
  findSpeciesByName,
  fuseSpeciesName,
  getAutogenFusionSpriteUrl,
  getBaseSpriteUrl,
  getCustomFusionSpriteUrl,
  getSpeciesById,
  type FusionSpecies,
} from "@/lib/fusion-engine";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Pokémon Fusion Generator",
  description:
    "Fuse any two of 501 Pokémon species with Infinite Fusion custom & autogen sprites, weighted base stats, abilities, and type effectiveness.",
  applicationCategory: "Tool",
  operatingSystem: "All",
  url: "https://randompokemongenerator.info/tools/fusion-generator",
};

const DEFAULT_HEAD_ID = 25; // Pikachu
const DEFAULT_BODY_ID = 6; // Charizard
const HISTORY_STORAGE_KEY = "lab_fusion_history_v2";

interface HistoryEntry {
  headId: number;
  bodyId: number;
  name: string;
  types: string[];
  bst: number;
}

type SpriteStage = "custom" | "autogen" | "fallback";

function pickRandomId(excludeId?: number): number {
  let candidate = FUSION_SPECIES[Math.floor(Math.random() * FUSION_SPECIES.length)].id;
  if (excludeId !== undefined && FUSION_SPECIES.length > 1) {
    while (candidate === excludeId) {
      candidate = FUSION_SPECIES[Math.floor(Math.random() * FUSION_SPECIES.length)].id;
    }
  }
  return candidate;
}

function FusionSprite({
  head,
  body,
  sizeClass = "w-56 h-56",
  compact = false,
  onResolvedUrl,
}: {
  head: FusionSpecies;
  body: FusionSpecies;
  sizeClass?: string;
  compact?: boolean;
  onResolvedUrl?: (url: string | null) => void;
}) {
  const [stage, setStage] = useState<SpriteStage>("custom");

  const src =
    stage === "custom"
      ? getCustomFusionSpriteUrl(head.id, body.id)
      : stage === "autogen"
        ? getAutogenFusionSpriteUrl(head.id, body.id)
        : null;

  useEffect(() => {
    if (onResolvedUrl) {
      onResolvedUrl(src);
    }
  }, [src, onResolvedUrl]);

  const handleImageError = () => {
    if (stage === "custom") {
      setStage("autogen");
    } else if (stage === "autogen") {
      setStage("fallback");
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`${sizeClass} relative flex items-center justify-center group`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${head.id}-${body.id}-${stage}`}
            src={src}
            alt={`${fuseSpeciesName(head.name, body.name)} fusion sprite (${head.name} + ${body.name})`}
            crossOrigin="anonymous"
            onError={handleImageError}
            className="w-full h-full object-contain drop-shadow-[0_0_32px_rgba(0,242,255,0.28)] group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-full rounded-2xl border border-dashed border-lab-accent/30 bg-white/[0.02] p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getBaseSpriteUrl(head.id)}
                alt={head.name}
                className="w-16 h-16 object-contain"
              />
              <span className="text-lab-accent font-black text-lg">+</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getBaseSpriteUrl(body.id)}
                alt={body.name}
                className="w-16 h-16 object-contain"
              />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-lab-text-muted">
              Composite Fallback
            </span>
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
                : "bg-amber-500/10 text-amber-300 border-amber-500/30"
          }`}
        >
          <Sparkles className="w-3 h-3" />
          {stage === "custom"
            ? "Custom Community Sprite"
            : stage === "autogen"
              ? "Autogen Sprite"
              : "Composite Fallback"}
        </span>
      )}
    </div>
  );
}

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
    const q = query.trim().toLowerCase();
    if (!q) return FUSION_SPECIES.slice(0, 60);
    return FUSION_SPECIES.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        String(s.id) === q ||
        s.types.some((t) => t.includes(q))
    ).slice(0, 60);
  }, [query]);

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
            #{String(selected.id).padStart(3, "0")}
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
        <div className="absolute left-4 right-4 top-[116px] z-50 rounded-2xl bg-[#0d1117] border border-lab-accent/30 shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-lab-border flex items-center gap-2 bg-white/[0.03]">
            <Search className="w-4 h-4 text-lab-accent ml-1 flex-shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, #ID, or type..."
              autoFocus
              className="w-full bg-transparent text-xs font-bold text-lab-text placeholder:text-lab-text-muted/60 outline-none py-1.5"
            />
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-white/[0.04]">
            {filtered.length === 0 ? (
              <p className="p-4 text-xs text-lab-text-muted text-center">
                No matching Pokémon in 501-species dex.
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
                      #{String(s.id).padStart(3, "0")}
                    </span>
                    <span className="text-xs font-bold text-lab-text truncate">
                      {s.name}
                    </span>
                  </span>
                  <span className="flex gap-1 flex-shrink-0">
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
            alt={`${selected.name} sprite`}
            className="w-16 h-16 object-contain"
          />
        </div>
        <div className="min-w-0">
          <h3 className="font-black text-lg text-lab-text truncate">
            {selected.name}
          </h3>
          <p className="text-[11px] text-lab-text-muted mb-2">
            {selected.category} Pokémon · BST{" "}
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

export default function FusionGeneratorPage() {
  const { team: savedTeam } = useLab();
  const [headId, setHeadId] = useState<number>(DEFAULT_HEAD_ID);
  const [bodyId, setBodyId] = useState<number>(DEFAULT_BODY_ID);
  const [lockHead, setLockHead] = useState(false);
  const [lockBody, setLockBody] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [activeSpriteUrl, setActiveSpriteUrl] = useState<string | null>(null);

  const head = useMemo(
    () => getSpeciesById(headId) ?? FUSION_SPECIES[0],
    [headId]
  );
  const body = useMemo(
    () => getSpeciesById(bodyId) ?? FUSION_SPECIES[5],
    [bodyId]
  );

  const fusedName = useMemo(
    () => fuseSpeciesName(head.name, body.name),
    [head.name, body.name]
  );
  const fusedTypes = useMemo(
    () => computeFusedTypes(head.types, body.types),
    [head.types, body.types]
  );
  const fusedStats = useMemo(() => computeFusedStats(head, body), [head, body]);
  const matchups = useMemo(
    () => computeDefensiveMatchups(fusedTypes),
    [fusedTypes]
  );
  const abilities = useMemo(
    () => computeCombinedAbilities(head, body),
    [head, body]
  );

  const reverseName = useMemo(
    () => fuseSpeciesName(body.name, head.name),
    [head.name, body.name]
  );
  const reverseTypes = useMemo(
    () => computeFusedTypes(body.types, head.types),
    [head.types, body.types]
  );
  const reverseStats = useMemo(() => computeFusedStats(body, head), [head, body]);

  const recordHistory = useCallback((nextHead: FusionSpecies, nextBody: FusionSpecies) => {
    const entry: HistoryEntry = {
      headId: nextHead.id,
      bodyId: nextBody.id,
      name: fuseSpeciesName(nextHead.name, nextBody.name),
      types: computeFusedTypes(nextHead.types, nextBody.types),
      bst: computeFusedStats(nextHead, nextBody).bst,
    };
    setHistory((prev) => {
      const deduped = prev.filter(
        (h) => !(h.headId === entry.headId && h.bodyId === entry.bodyId)
      );
      const next = [entry, ...deduped].slice(0, 6);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  // Hydrate URL query params (?head=&body=) & localStorage history after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const params = new URLSearchParams(window.location.search);
      const qHead = Number(params.get("head"));
      const qBody = Number(params.get("body"));
      if (getSpeciesById(qHead) && getSpeciesById(qBody)) {
        setHeadId(qHead);
        setBodyId(qBody);
      }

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
    return () => {
      active = false;
    };
  }, []);

  const applyFusion = useCallback(
    (nextHeadId: number, nextBodyId: number) => {
      const h = getSpeciesById(nextHeadId);
      const b = getSpeciesById(nextBodyId);
      if (!h || !b) return;
      setHeadId(h.id);
      setBodyId(b.id);
      recordHistory(h, b);
    },
    [recordHistory]
  );

  const handleRandomize = () => {
    const nextHeadId = lockHead ? head.id : pickRandomId(lockBody ? body.id : undefined);
    const nextBodyId = lockBody ? body.id : pickRandomId(nextHeadId);
    applyFusion(nextHeadId, nextBodyId);
  };

  const handleSwap = () => {
    applyFusion(body.id, head.id);
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/tools/fusion-generator?head=${head.id}&body=${body.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback: update URL bar
      window.history.replaceState(null, "", `?head=${head.id}&body=${body.id}`);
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

      // Dark Pokédex Lab backdrop
      const grad = ctx.createLinearGradient(0, 0, 800, 440);
      grad.addColorStop(0, "#0a0c10");
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 440);

      ctx.strokeStyle = "rgba(0, 242, 255, 0.35)";
      ctx.lineWidth = 3;
      ctx.strokeRect(16, 16, 768, 408);

      // Load sprite if available
      if (activeSpriteUrl) {
        const img = new window.Image();
        img.crossOrigin = "anonymous";
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = activeSpriteUrl;
        });
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, 56, 86, 260, 260);
        }
      }

      ctx.fillStyle = "#00f2ff";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(`IF #${head.id}.${body.id} // ${head.name.toUpperCase()} + ${body.name.toUpperCase()}`, 348, 76);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 44px sans-serif";
      ctx.fillText(fusedName, 348, 128);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(`Types: ${fusedTypes.map((t) => t.toUpperCase()).join(" / ")}   |   Tier ${fusedStats.tier} (BST ${fusedStats.bst})`, 348, 162);

      const statLabels = [
        ["HP", fusedStats.hp, "#ff3e3e"],
        ["ATK", fusedStats.atk, "#ff9a3e"],
        ["DEF", fusedStats.def, "#ffd83e"],
        ["SPA", fusedStats.spa, "#3e9aff"],
        ["SPD", fusedStats.spd, "#3eff9a"],
        ["SPE", fusedStats.spe, "#ff3ea5"],
      ] as const;

      statLabels.forEach(([lbl, val, color], idx) => {
        const y = 204 + idx * 32;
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

  // Match any 2 saved Lab Team Pokémon into Infinite Fusion IDs
  const labTeamPair = useMemo(() => {
    const matched = savedTeam
      .map((p) => findSpeciesByName(p.name))
      .filter((s): s is FusionSpecies => Boolean(s));
    return matched.length >= 2 ? [matched[0], matched[1]] : null;
  }, [savedTeam]);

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
            className="group flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-lab-text-muted hover:text-lab-accent transition-colors mb-6"
          >
            <Terminal className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            Back to Tools
          </Link>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-5">
            <Zap className="w-3.5 h-3.5 text-lab-accent animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
              501 Species · Live Vault Sprites · Weighted Stats
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-lab-text tracking-tighter uppercase mb-4 italic">
            Pokémon <span className="text-lab-accent text-glow">Fusion Generator</span>
          </h1>

          <p className="text-lab-text-muted font-medium text-base md:text-lg max-w-2xl leading-relaxed">
            Splice any two of 501 Infinite Fusion Pokémon with custom community sprites,
            official weighted base stats, abilities, and full defensive type matchups.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-5xl space-y-10">
        {/* Iconic Presets & Lab Team Quick Action */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {ICONIC_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyFusion(preset.headId, preset.bodyId)}
              className={`px-3.5 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                head.id === preset.headId && body.id === preset.bodyId
                  ? "bg-lab-accent text-lab-bg border-lab-accent font-black"
                  : "bg-white/5 text-lab-text-muted border-white/10 hover:border-lab-accent/40 hover:text-lab-text"
              }`}
            >
              {preset.label}
            </button>
          ))}
          {labTeamPair && (
            <button
              type="button"
              onClick={() => applyFusion(labTeamPair[0].id, labTeamPair[1].id)}
              className="px-3.5 py-2 rounded-xl text-[11px] font-black border border-emerald-400/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition-all"
            >
              Lab Team: {labTeamPair[0].name} × {labTeamPair[1].name}
            </button>
          )}
        </div>

        {/* Selectors & Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
          <SpeciesSelector
            label="Head Pokémon"
            roleHint="Governs Primary Type, HP, Sp. Atk & Sp. Def"
            selected={head}
            locked={lockHead}
            onToggleLock={() => setLockHead((v) => !v)}
            onSelect={(s) => applyFusion(s.id, body.id)}
          />

          <div className="flex md:flex-col items-center justify-center gap-3 py-1">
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
              aria-label="Generate Random Pokémon Fusion"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-lab-accent text-lab-bg font-black rounded-2xl hover:shadow-[0_0_30px_rgba(0,242,255,0.4)] transition-all active:scale-95 text-xs uppercase tracking-[0.15em]"
            >
              <RefreshCw className="w-4 h-4" />
              Fuse Random
            </button>
          </div>

          <SpeciesSelector
            label="Body Pokémon"
            roleHint="Governs Secondary Type, Attack, Defense & Speed"
            selected={body}
            locked={lockBody}
            onToggleLock={() => setLockBody((v) => !v)}
            onSelect={(s) => applyFusion(head.id, s.id)}
          />
        </div>

        {/* Primary Fusion Output Card */}
        <div className="glass-card p-6 md:p-10 relative overflow-hidden bg-gradient-to-br from-lab-accent/[0.06] to-transparent border-lab-accent/30 shadow-[0_0_60px_rgba(0,242,255,0.12)]">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-white/10">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-lab-accent">
              <Dna className="w-4 h-4" />
              <span>
                Hybrid Signature #{head.id}.{body.id}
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
                key={`${head.id}-${body.id}`}
                head={head}
                body={body}
                sizeClass="w-56 h-56 md:w-64 md:h-64"
                onResolvedUrl={setActiveSpriteUrl}
              />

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
              </div>
            </div>

            {/* Right: Stats + Abilities + Reverse Preview */}
            <div className="lg:col-span-7 space-y-6">
              {/* Weighted Stats */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-lab-accent">
                    Weighted Fusion Base Stats
                  </h3>
                  <span className="text-[10px] font-mono text-lab-text-muted">
                    {head.name} ({fusedStats.headBst}) + {body.name} ({fusedStats.bodyBst})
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
                    key={`rev-${body.id}-${head.id}`}
                    head={body}
                    body={head}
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
              Resistances & Immunities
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
                  key={`${h.headId}-${h.bodyId}`}
                  type="button"
                  onClick={() => applyFusion(h.headId, h.bodyId)}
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
      </div>
    </div>
  );
}
