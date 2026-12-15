"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { RefreshCw, Dna, ArrowRight } from "lucide-react";
import {
  computeBst,
  fuseSpeciesName,
  getOfficialArtworkUrl,
  type FusionSpecies,
} from "@/lib/fusion-engine";

function sampleFour(pool: FusionSpecies[]): FusionSpecies[] {
  if (pool.length <= 4) return pool;
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 4);
}

export default function ScopedGeneratorWidget({
  species,
  scopeLabel,
}: {
  species: FusionSpecies[];
  scopeLabel: string;
}) {
  // Deterministic initial slice for zero SSR hydration mismatch
  const [picks, setPicks] = useState<FusionSpecies[]>(() => species.slice(0, 4));

  const reroll = useCallback(() => {
    setPicks(sampleFour(species));
  }, [species]);

  const fusePair =
    picks.length >= 2
      ? {
          head: picks[0],
          body: picks[1],
          name: fuseSpeciesName(picks[0].name, picks[1].name),
        }
      : null;

  return (
    <div className="glass-card p-6 md:p-8 border-lab-accent/30 bg-gradient-to-br from-lab-accent/[0.06] to-transparent">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-lab-accent">
            Instant Scoped Picker
          </p>
          <h2 className="text-xl md:text-2xl font-black text-lab-text tracking-tight">
            Random {scopeLabel} Pokémon Generator
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={reroll}
            className="lab-button lab-button-primary px-5 py-2.5 text-xs uppercase tracking-widest"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Roll {scopeLabel}</span>
          </button>

          {fusePair && (
            <Link
              href={`/tools/fusion-generator?head=${fusePair.head.id}&body=${fusePair.body.id}`}
              prefetch={false}
              className="lab-button lab-button-outline px-4 py-2.5 text-xs uppercase tracking-wider"
            >
              <Dna className="w-4 h-4" />
              <span>Fuse {fusePair.name}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {picks.map((p) => {
          const bst = computeBst(p.stats);
          return (
            <Link
              key={p.id}
              href={`/tools/fusion-generator?head=${p.id}&body=${fusePair?.body.id ?? p.id}`}
              prefetch={false}
              className="rounded-2xl bg-white/[0.03] border border-white/10 hover:border-lab-accent/50 p-4 flex flex-col items-center text-center transition-colors group"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getOfficialArtworkUrl(p.id)}
                alt={`${p.name} artwork`}
                width={96}
                height={96}
                loading="lazy"
                className="w-24 h-24 object-contain mb-3 group-hover:scale-105 transition-transform"
              />
              <span className="text-[10px] font-mono text-lab-text-muted">
                #{String(p.id).padStart(4, "0")} · Gen {p.gen}
              </span>
              <span className="text-sm font-black text-lab-text group-hover:text-lab-accent transition-colors truncate w-full">
                {p.name}
              </span>
              <div className="flex gap-1.5 mt-2">
                {p.types.map((t) => (
                  <span
                    key={t}
                    className={`text-[9px] font-black uppercase text-white px-2 py-0.5 rounded bg-type-${t}`}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <span className="text-[10px] font-mono text-slate-300 mt-2">
                BST {bst}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
