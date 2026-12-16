import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Catch Rate Calculator — Exact Odds",
  description:
    "Calculate exact Pokémon capture probability by Poké Ball multiplier, HP remaining, and Sleep/Paralysis status across Generations 1–9.",
  path: "/tools/catch-rate",
  ogTitle: "Pokémon Catch Rate Calculator",
  keywords: [
    "pokemon catch rate calculator",
    "pokemon catch probability",
    "pokeball catch rate",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
