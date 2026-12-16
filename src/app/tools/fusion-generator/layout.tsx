import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Fusion Generator — Fuse All 1,025 Species",
  description:
    "Fuse any two Gen 1–9 Pokémon across 1,050,625 combinations. Get Infinite Fusion sprites, live Canvas hybrids, weighted stats, and type matchups.",
  path: "/tools/fusion-generator",
  ogTitle: "All-1,025 Pokémon Fusion Generator (Gen 1–9)",
  keywords: [
    "pokemon fusion generator",
    "random pokemon fusion generator",
    "pokemon infinite fusion generator",
    "pokemon combiner",
    "pokemon fusion stats calculator",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
