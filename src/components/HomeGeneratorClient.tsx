"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { getRandomPokemon, type Pokemon, type PokemonCount } from "@/lib/pokeapi";
import { INITIAL_POKEMON } from "@/lib/initial-data";
import { PokemonCard } from "@/components/PokemonCard";
import { FilterPanel } from "@/components/FilterPanel";
import ScanningOverlay from "@/components/ScanningOverlay";
import { AdSenseBuffer } from "@/components/AdSenseBuffer";
import { RefreshCw, ChevronRight, Terminal } from "lucide-react";

const PokemonModal = dynamic(
  () => import("@/components/PokemonModal").then((mod) => mod.PokemonModal),
  { ssr: false }
);

export default function HomeGeneratorClient() {
  const [pokemon, setPokemon] = useState<Pokemon[]>(INITIAL_POKEMON);
  const [loading, setLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);
  const [filters, setFilters] = useState<{
    region: string;
    type: string;
    count: PokemonCount;
    isLegendary: boolean;
    isMythical: boolean;
  }>({
    region: "all",
    type: "all",
    count: 12,
    isLegendary: false,
    isMythical: false,
  });

  const [selectedPokemon, setSelectedPokemon] = useState<Pokemon | null>(null);

  const preloadImages = (pList: Pokemon[]) => {
    if (typeof window === "undefined" || pList.length === 0) return;
    pList.slice(0, 6).forEach((p) => {
      const img = new window.Image();
      img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.id}.png`;
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const cached = localStorage.getItem("poke_gen_results");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPokemon(parsed);
          }
        } catch {
          // Ignore malformed local cache
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const results = await getRandomPokemon(filters.count, {
        region: filters.region,
        type: filters.type,
        isLegendary: filters.isLegendary,
        isMythical: filters.isMythical,
      });
      await new Promise((resolve) => setTimeout(resolve, 450));
      setPokemon(results);
      preloadImages(results);
      localStorage.setItem("poke_gen_results", JSON.stringify(results));
    } catch (error) {
      console.error("Generation failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setVisibleCount(12);
    handleGenerate();
  };

  return (
    <>
      <section
        aria-label="Random Pokémon Generator Controls and Results"
        className="container mx-auto px-4 md:px-8 mt-2 relative z-20 pb-24"
      >
        <div className="max-w-6xl mx-auto">
          <FilterPanel
            onGenerate={handleRefresh}
            filters={filters}
            setFilters={setFilters}
            loading={loading}
          />

          <h2 className="sr-only">Generated Pokémon Results</h2>

          <div className="relative min-h-[560px] mt-10">
            <ScanningOverlay isVisible={loading} />

            {/* Results Grid */}
            <div
              className={`grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 transition-all duration-300 ${
                loading ? "opacity-25 scale-[0.98]" : "opacity-100 scale-100"
              }`}
            >
              {pokemon.slice(0, visibleCount).map((p, i) => (
                <PokemonCard
                  key={`${p.id}-${i}`}
                  pokemon={p}
                  index={i}
                  onShowDetails={setSelectedPokemon}
                />
              ))}
            </div>

            {/* Empty state */}
            {!loading && pokemon.length === 0 && (
              <div className="flex flex-col items-center justify-center py-28 px-6 glass-card border-dashed">
                <div className="w-20 h-20 bg-lab-accent/5 rounded-full flex items-center justify-center mb-6 text-lab-accent border border-lab-accent/20">
                  <Terminal className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-black text-lab-text mb-2 uppercase tracking-tighter italic">
                  Signal Interference
                </h3>
                <p className="text-lab-text-muted text-center max-w-sm">
                  We couldn&apos;t detect any Pokémon matching those specific parameters. Adjust your filters and try again.
                </p>
              </div>
            )}
          </div>

          {/* Pagination Area */}
          {!loading && pokemon.length > visibleCount && (
            <div className="flex justify-center mt-14 relative z-30">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="lab-button lab-button-outline px-12 py-4 uppercase tracking-[0.2em] text-xs font-black group"
              >
                <span>Extend Buffer Range</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          )}

          {/* Secondary Refresh Area */}
          {!loading && pokemon.length > 0 && (
            <div className="mt-20 p-10 glass-card flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-lab-accent/10 flex items-center justify-center mb-5 text-lab-accent border border-lab-accent/20">
                <RefreshCw className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black mb-2 uppercase tracking-tighter text-lab-text">
                Ready for a new list?
              </h3>
              <p className="text-lab-text-muted mb-7 max-w-md">
                Clear current results and generate a fresh set of Pokémon.
              </p>
              <button
                type="button"
                onClick={handleRefresh}
                className="lab-button lab-button-primary min-w-[240px]"
              >
                <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-700" />
                <span>Generate New Pokémon</span>
              </button>
            </div>
          )}

          <AdSenseBuffer id="home-middle-ad" height="280px" className="mt-16" />
        </div>
      </section>

      {selectedPokemon && (
        <div className="relative z-[1000]">
          <PokemonModal
            pokemon={selectedPokemon}
            onClose={() => setSelectedPokemon(null)}
          />
        </div>
      )}
    </>
  );
}
