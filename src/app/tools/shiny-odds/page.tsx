"use client";

import { useState } from "react";
import Link from "next/link";

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Pokémon Shiny Odds Calculator",
    description:
      "Calculate shiny Pokémon encounter probabilities across Masuda Method, Shiny Charm, Gen 9 Mass Outbreaks, SOS Chaining, and Full Odds.",
    applicationCategory: "EducationalApplication",
    operatingSystem: "All",
    url: "https://randompokemongenerator.info/tools/shiny-odds",
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://randompokemongenerator.info/" },
      { "@type": "ListItem", position: 2, name: "Tools", item: "https://randompokemongenerator.info/tools" },
      { "@type": "ListItem", position: 3, name: "Shiny Odds Calculator", item: "https://randompokemongenerator.info/tools/shiny-odds" },
    ],
  },
];

interface ShinyMethod {
  name: string;
  game: string;
  baseOdds: number;
  withCharm: number;
  description: string;
  emoji: string;
  tips: string;
}

const METHODS: ShinyMethod[] = [
  { name: "Full Odds (No method)", game: "All Games", baseOdds: 1/4096, withCharm: 3/4096, description: "Standard encounter without any shiny hunting method.", emoji: "🎲", tips: "Save before encounter, soft-reset if not shiny." },
  { name: "Masuda Method", game: "Gen 4+", baseOdds: 6/4096, withCharm: 8/4096, description: "Breed two Pokémon from games in different real-world languages.", emoji: "🌍", tips: "Use a foreign Ditto from the GTS or trading for easiest setup." },
  { name: "Chain Fishing", game: "Gen 6 (XY)", baseOdds: 300/4096, withCharm: 300/4096, description: "Fish in the same spot repeatedly without breaking the chain.", emoji: "🎣", tips: "Don't move from the spot. Use a Pokémon with Suction Cups ability." },
  { name: "DexNav Chaining", game: "Gen 6 (ORAS)", baseOdds: 40/4096, withCharm: 43/4096, description: "Sneak up on wild Pokémon and build up DexNav search chains.", emoji: "📟", tips: "Chain to 40+ for best odds. Crouch in tall grass to avoid breaking chain." },
  { name: "SOS Chaining", game: "Gen 7 (SM/USUM)", baseOdds: 1/683, withCharm: 1/512, description: "Force a Pokémon to call allies by chaining SOS battles to 31+.", emoji: "📞", tips: "Use a Pokémon with Harvest + Leppa Berry to never run out of PP." },
  { name: "Poké Radar Chaining", game: "Gen 4 (DPPt)", baseOdds: 1/200, withCharm: 1/200, description: "Build a chain of 40 with the Poké Radar in grass for best odds.", emoji: "📡", tips: "Always enter the shaking patch that is farthest from you." },
  { name: "Random Encounter (Charm)", game: "Gen 6+", baseOdds: 1/4096, withCharm: 3/4096, description: "Standard wild encounter with Shiny Charm active.", emoji: "✨", tips: "Complete the Pokédex to get the Shiny Charm from the game director." },
  { name: "Horde Encounter", game: "Gen 6 (XY/ORAS)", baseOdds: 5/4096, withCharm: 15/4096, description: "5 Pokémon appear at once, giving 5× the chances per encounter.", emoji: "👥", tips: "Use Sweet Scent to trigger hordes. Bring a Pokémon with Pressure." },
  { name: "Consecutive Outbreaks", game: "Gen 9 (SV)", baseOdds: 1/100, withCharm: 1/50, description: "Battle or catch 60 of the same species in Mass Outbreaks.", emoji: "🌊", tips: "Battle 60 in the outbreak, then save and reload for best spawn odds." },
];

export default function ShinyOddsPage() {
  const [encounters, setEncounters] = useState(100);
  const [useCharm, setUseCharm] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(METHODS[0]);

  const odds = useCharm ? selectedMethod.withCharm : selectedMethod.baseOdds;
  const oddsDisplay = Math.round(1 / odds);
  const probability = (1 - Math.pow(1 - odds, encounters)) * 100;
  const expectedEncounters = Math.round(1 / odds);

  const getShinyEmoji = (p: number) => p >= 90 ? "🌟" : p >= 50 ? "✨" : p >= 25 ? "⭐" : p >= 10 ? "💫" : "🎲";
  const getColor = (p: number) => p >= 80 ? "#15803d" : p >= 50 ? "#a16207" : p >= 25 ? "#c2410c" : "#b91c1c";

  return (
    <div className="w-full min-h-screen bg-white text-slate-900 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="py-8 bg-[#F8FAFC] border-b border-slate-100">
        <div className="container mx-auto px-4 sm:px-6 text-center">
          <Link href="/tools" prefetch={false} className="text-xs text-slate-600 hover:text-red-700 font-bold uppercase tracking-widest mb-4 inline-block">← All Tools</Link>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-3">✨ Shiny Odds <span className="text-red-700 italic">Calculator</span></h1>
          <p className="text-slate-600 max-w-md mx-auto">Calculate your exact shiny Pokémon hunting probability for every method across all games.</p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10 max-w-3xl">
        {/* Shiny Charm Toggle */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="font-black text-yellow-900 text-sm">✨ Shiny Charm</p>
            <p className="text-xs text-yellow-800">Obtained by completing the Pokédex</p>
          </div>
          <button
            type="button"
            aria-label="Toggle Shiny Charm"
            aria-pressed={useCharm}
            onClick={() => setUseCharm(c => !c)}
            className={`w-14 h-7 rounded-full transition-colors relative shrink-0 ${useCharm ? "bg-yellow-500" : "bg-slate-400"}`}
          >
            <div className={`w-6 h-6 bg-white rounded-full absolute top-0.5 transition-transform shadow ${useCharm ? "translate-x-7" : "translate-x-0.5"}`} />
          </button>
        </div>

        {/* Method selector */}
        <div className="mb-6">
          <h2 className="font-black text-slate-900 mb-3 text-sm uppercase tracking-wider">Select Hunting Method</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {METHODS.map(m => (
              <button key={m.name} onClick={() => setSelectedMethod(m)}
                className={`flex items-start gap-2 p-3 rounded-xl border text-left transition-all ${selectedMethod.name === m.name ? "bg-red-700 text-white border-red-700" : "bg-white border-slate-200 hover:border-red-700/40 text-slate-800"}`}
              >
                <span className="text-lg flex-shrink-0">{m.emoji}</span>
                <div>
                  <p className="font-black text-xs">{m.name}</p>
                  <p className={`text-[9px] font-bold ${selectedMethod.name === m.name ? "text-white/90" : "text-slate-600"}`}>{m.game}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Selected method info */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6">
          <div className="flex items-start gap-3 mb-3">
            <span className="text-3xl">{selectedMethod.emoji}</span>
            <div>
              <h3 className="font-black text-slate-900">{selectedMethod.name}</h3>
              <p className="text-xs text-slate-600">{selectedMethod.game}</p>
            </div>
          </div>
          <p className="text-sm text-slate-700 mb-3">{selectedMethod.description}</p>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
            <p className="text-xs font-black text-blue-900">💡 Tip: {selectedMethod.tips}</p>
          </div>
        </div>

        {/* Encounter counter */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6">
          <label htmlFor="shiny-encounters-number" className="font-black text-slate-900 mb-3 text-sm uppercase tracking-wider block">How many encounters?</label>
          <div className="flex gap-3 items-center">
            <input type="range" aria-label="Encounters range slider" min={1} max={10000} value={encounters} onChange={e => setEncounters(Number(e.target.value))} className="flex-1 min-w-0 accent-red-700" />
            <input id="shiny-encounters-number" type="number" aria-label="Number of encounters" min={1} max={99999} value={encounters} onChange={e => setEncounters(Number(e.target.value))}
              className="w-24 border border-slate-300 rounded-xl px-3 py-2 text-sm font-black text-slate-800 text-center outline-none focus:border-red-700 shrink-0"
            />
          </div>
          <div className="flex gap-2 mt-3 flex-wrap">
            {[50,100,200,500,1000,4096].map(n => (
              <button key={n} onClick={() => setEncounters(n)} className={`px-3 py-1.5 rounded-full text-xs font-black transition-colors ${encounters === n ? "bg-red-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                {n.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 sm:p-8 text-center shadow-lg">
          <p className="text-xs font-black uppercase tracking-widest text-slate-600 mb-2">After {encounters.toLocaleString()} encounters</p>
          <div className="text-6xl sm:text-7xl mb-2">{getShinyEmoji(probability)}</div>
          <div className="text-5xl sm:text-6xl font-black mb-3" style={{color: getColor(probability)}}>
            {probability < 0.01 ? "<0.01" : probability > 99.99 ? ">99.99" : probability.toFixed(2)}%
          </div>
          <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden mb-6">
            <div className="h-full rounded-full transition-all duration-500" style={{width:`${Math.min(100,probability)}%`, backgroundColor: getColor(probability)}} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50 rounded-2xl p-4">
              <p className="text-xl font-black text-slate-800">1/{oddsDisplay.toLocaleString()}</p>
              <p className="text-[10px] text-slate-600 font-black uppercase mt-1">Base Odds</p>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4">
              <p className="text-xl font-black text-slate-800">{expectedEncounters.toLocaleString()}</p>
              <p className="text-[10px] text-slate-600 font-black uppercase mt-1">Expected Avg</p>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4">
              <p className="text-xl font-black" style={{color: useCharm ? "#a16207" : "#475569"}}>{useCharm ? "✨ ON" : "OFF"}</p>
              <p className="text-[10px] text-slate-600 font-black uppercase mt-1">Shiny Charm</p>
            </div>
          </div>
        </div>

        {/* All methods comparison */}
        <div className="mt-8">
          <h3 className="font-black text-slate-900 mb-4 text-sm uppercase tracking-wider">📊 All Methods Comparison</h3>
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 font-black text-slate-700 uppercase tracking-wider">Method</th>
                  <th className="text-right px-4 py-3 font-black text-slate-700 uppercase tracking-wider">Odds</th>
                  <th className="text-right px-4 py-3 font-black text-slate-700 uppercase tracking-wider">With Charm</th>
                </tr>
              </thead>
              <tbody>
                {METHODS.map((m, i) => (
                  <tr key={m.name} className={`border-b border-slate-100 ${i % 2 === 0 ? "" : "bg-slate-50/50"}`}>
                    <td className="px-4 py-3 font-bold text-slate-800">{m.emoji} {m.name}</td>
                    <td className="px-4 py-3 text-right font-black text-slate-800">1/{Math.round(1/m.baseOdds).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-black text-amber-700">1/{Math.round(1/m.withCharm).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
