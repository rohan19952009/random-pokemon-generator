import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pokémon Fusion Generator - 500+ Species, Custom Sprites & Stats",
  description:
    "Fuse any two of 501 Infinite Fusion Pokémon! View custom & autogen sprites, fused base stats, BST tiers, abilities, type weaknesses, and reverse fusions.",
  alternates: {
    canonical: "https://randompokemongenerator.info/tools/fusion-generator",
  },
  openGraph: {
    title: "Pokémon Fusion Generator | Random Pokémon Generator",
    description:
      "Fuse 501 Pokémon species with real custom sprites, weighted base stats, and full defensive type matchups.",
    url: "https://randompokemongenerator.info/tools/fusion-generator",
  },
  keywords: [
    "pokemon fusion generator",
    "pokemon infinite fusion generator",
    "pokemon fusion",
    "fuse pokemon",
    "pokemon fusion stats calculator",
  ],
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
