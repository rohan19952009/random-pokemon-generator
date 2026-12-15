import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pokémon Fusion Generator - All 1,025 Gen 1–9 Pokémon & Custom Sprites",
  description:
    "Fuse any two of all 1,025 Pokémon (Gen 1 Kanto through Gen 9 Paldea)! Over 1,050,625 combinations with Infinite Fusion custom sprites, real-time Canvas Fusion synthesis, weighted base stats, abilities, and type matchups.",
  alternates: {
    canonical: "https://randompokemongenerator.info/tools/fusion-generator",
  },
  openGraph: {
    title: "All-1,025 Pokémon Fusion Generator | Random Pokémon Generator",
    description:
      "Fuse any two of 1,025 Gen 1–9 Pokémon species with Infinite Fusion sprites, live procedural Canvas fusion, weighted base stats, and full defensive type matchups.",
    url: "https://randompokemongenerator.info/tools/fusion-generator",
  },
  keywords: [
    "pokemon fusion generator",
    "all 1025 pokemon fusion generator",
    "gen 9 pokemon fusion generator",
    "pokemon infinite fusion generator",
    "fuse any pokemon",
    "pokemon fusion stats calculator",
  ],
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
