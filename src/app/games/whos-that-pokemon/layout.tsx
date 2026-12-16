import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Who's That Pokémon? — Silhouette Guessing Game",
  description:
    "Identify Pokémon from their silhouette across all 1,025 Gen 1–9 species with progressive hints and streak tracking.",
  path: "/games/whos-that-pokemon",
  ogTitle: "Who's That Pokémon? Silhouette Game",
  keywords: [
    "whos that pokemon",
    "pokemon silhouette game",
    "guess the pokemon",
    "pokemon quiz",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
