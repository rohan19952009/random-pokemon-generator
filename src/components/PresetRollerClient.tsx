"use client";

import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { RefreshCw, Check, Copy, Plus, Sparkles, Shield } from "lucide-react";
import {
  FUSION_SPECIES,
  computeBst,
  getOfficialArtworkUrl,
  type FusionSpecies,
} from "@/lib/fusion-engine";
import { useLab } from "@/context/LabContext";
import { trackEvent } from "@/lib/analytics";
import { toPokemonSlug } from "@/lib/seo-utils";

export type PresetMode = "nuzlocke" | "legendary" | "starter" | "shiny";

const STARTER_IDS = new Set([
  1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393,
  495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816,
  906, 909, 912,
]);

function shufflePick<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

function toLabPokemon(s: FusionSpecies, isShiny = false) {
  return {
    id: s.id,
    name: s.name,
    types: s.types,
    imageUrl: isShiny
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${s.id}.png`
      : getOfficialArtworkUrl(s.id),
    height: 10,
    weight: 100,
    isLegendary: s.isLegendary,
    isMythical: s.isMythical,
    stats: {
      hp: s.stats.hp,
      attack: s.stats.atk,
      defense: s.stats.def,
      specialAttack: s.stats.spa,
      specialDefense: s.stats.spd,
      speed: s.stats.spe,
    },
    abilities: s.abilities,
    flavorText: "",
    relations: { doubleDamageFrom: [], halfDamageFrom: [], noDamageFrom: [] },
  };
}

export default function PresetRollerClient({
  mode,
  initialIds,
}: {
  mode: PresetMode;
  initialIds: number[];
}) {
  const { addToTeam, isPokemonInTeam } = useLab();
  const [genFilter, setGenFilter] = useState<number>(0);
  const [excludeLegendaries, setExcludeLegendaries] = useState<boolean>(mode === "nuzlocke");
  const [rollCount, setRollCount] = useState<number>(mode === "starter" ? 3 : 6);
  const [copiedShowdown, setCopiedShowdown] = useState(false);

  const [picks, setPicks] = useState<FusionSpecies[]>(() =>
    initialIds
      .map((id) => FUSION_SPECIES.find((s) => s.id === id))
      .filter((s): s is FusionSpecies => Boolean(s))
  );

  const pool = useMemo(() => {
    return FUSION_SPECIES.filter((s) => {
      if (genFilter > 0 && s.gen !== genFilter) return false;
      if (mode === "legendary" && !s.isLegendary && !s.isMythical) return false;
      if (mode === "starter" && !STARTER_IDS.has(s.id)) return false;
      if (mode === "nuzlocke" && excludeLegendaries && (s.isLegendary || s.isMythical)) return false;
      return true;
    });
  }, [genFilter, excludeLegendaries, mode]);

  const handleRoll = useCallback(() => {
    const picked = shufflePick(pool, Math.min(rollCount, pool.length));
    setPicks(picked);
    trackEvent("random_fusion", { preset: mode, count: picked.length, gen: genFilter });
  }, [pool, rollCount, mode, genFilter]);

  const handleCopyShowdown = async () => {
    const text = picks
      .map((p) => `${p.name}\nAbility: ${p.abilities[0] || "Standard"}\n- Tackle`)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShowdown(true);
      globalThis.setTimeout(() => setCopiedShowdown(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="glass-card p-6 md:p-8 border-lab-accent/25 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
            <span>Generation:</span>
            <select
              value={genFilter}
              onChange={(e) => setGenFilter(Number(e.target.value))}
              className="h-10 px-3 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-lab-text outline-none focus:border-lab-accent"
            >
              <option value={0} className="bg-lab-bg text-lab-text">All Gen 1–9</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
                <option key={g} value={g} className="bg-lab-bg text-lab-text">Gen {g}</option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
            <span>Slots:</span>
            <select
              value={rollCount}
              onChange={(e) => setRollCount(Number(e.target.value))}
              className="h-10 px-3 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-lab-text outline-none focus:border-lab-accent"
            >
              {[1, 3, 6].map((c) => (
                <option key={c} value={c} className="bg-lab-bg text-lab-text">{c}</option>
              ))}
            </select>
          </label>

          {mode === "nuzlocke" && (
            <button
              type="button"
              onClick={() => setExcludeLegendaries((v) => !v)}
              aria-pressed={excludeLegendaries}
              className={`h-10 px-3.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                excludeLegendaries
                  ? "bg-lab-accent/15 border-lab-accent text-lab-accent"
                  : "bg-white/5 border-white/15 text-slate-300"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{excludeLegendaries ? "No Legendaries (On)" : "Allow Legendaries"}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShowdown}
            className="h-11 px-4 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-slate-200 hover:border-lab-accent hover:text-lab-accent flex items-center gap-2 transition-colors"
          >
            {copiedShowdown ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copiedShowdown ? "Copied Showdown" : "Copy Showdown"}</span>
          </button>

          <button
            type="button"
            onClick={handleRoll}
            className="lab-button lab-button-primary h-11 text-xs uppercase tracking-wider"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Roll ({pool.length} Eligible)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {picks.map((p) => {
          const bst = computeBst(p.stats);
          const inTeam = isPokemonInTeam(p.id);
          const imgSrc =
            mode === "shiny"
              ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${p.id}.png`
              : getOfficialArtworkUrl(p.id);

          return (
            <div
              key={p.id}
              className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex items-center gap-4"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgSrc}
                alt={`${p.name} ${mode === "shiny" ? "shiny " : ""}artwork`}
                width={80}
                height={80}
                onError={(e) => {
                  const fallback = getOfficialArtworkUrl(p.id);
                  if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                }}
                className="w-20 h-20 object-contain shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-400">
                    #{String(p.id).padStart(4, "0")} · Gen {p.gen}
                  </span>
                  {mode === "shiny" && (
                    <span className="text-[10px] font-bold text-amber-300 inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Shiny
                    </span>
                  )}
                </div>
                <p className="text-lg font-black text-lab-text truncate">{p.name}</p>
                <div className="flex flex-wrap gap-1 my-1.5">
                  {p.types.map((t) => (
                    <span
                      key={t}
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase text-white bg-type-${t}`}
                    >
                      {t}
                    </span>
                  ))}
                  <span className="text-[11px] font-mono text-slate-300 ml-1">BST {bst}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!inTeam) addToTeam(toLabPokemon(p, mode === "shiny"));
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 transition-colors ${
                      inTeam
                        ? "bg-lab-accent text-lab-bg"
                        : "bg-white/5 border border-white/15 text-slate-200 hover:border-lab-accent"
                    }`}
                  >
                    {inTeam ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    <span>{inTeam ? "Saved" : "Save"}</span>
                  </button>
                  <Link
                    href={`/tools/fusion-generator#head=${p.id}&body=6`}
                    prefetch={false}
                    className="text-[11px] font-bold text-lab-accent hover:underline"
                    aria-label={`Open ${p.name} in Fusion Lab (${toPokemonSlug(p.name)})`}
                  >
                    Fuse →
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
