import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Wordle — Guess the Pokémon in 6 Tries",
  description:
    "Solve daily-style Pokémon Wordle puzzles in 6 attempts using type, generation, and legendary clues in your browser.",
  path: "/games/pokemon-wordle",
  ogTitle: "Pokémon Wordle Guessing Game",
  keywords: [
    "pokemon wordle",
    "pokedle",
    "pokemon guessing game",
    "guess pokemon",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
