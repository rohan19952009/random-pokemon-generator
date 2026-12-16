import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Stat Comparison Tool — Side-by-Side BST",
  description:
    "Compare base stats, typing, and HP through Speed differentials between any two Pokémon side by side across all 1,025 species.",
  path: "/tools/compare",
  ogTitle: "Pokémon Compare Tool — Side-by-Side Stats",
  keywords: [
    "pokemon compare",
    "pokemon stat comparison",
    "pokemon vs pokemon",
    "pokemon fusion comparison",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
