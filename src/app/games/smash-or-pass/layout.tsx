import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Smash or Pass — Vote on All 1,025 Species",
  description:
    "Play Pokémon Smash or Pass across all 1,025 Gen 1–9 Pokémon using keyboard arrows or swipe buttons and review your picks.",
  path: "/games/smash-or-pass",
  ogTitle: "Pokémon Smash or Pass Voting Game",
  keywords: [
    "pokemon smash or pass",
    "pokemon voting game",
    "rate all pokemon",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
