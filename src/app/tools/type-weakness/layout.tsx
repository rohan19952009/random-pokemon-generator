import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Type Weakness Calculator — Dual-Type Chart",
  description:
    "Calculate exact 4x, 2x, 0.5x, 0.25x, and immunity multipliers for any single or dual-type Pokémon across Gen 1–9.",
  path: "/tools/type-weakness",
  ogTitle: "Pokémon Type Weakness & Resistance Calculator",
  keywords: [
    "pokemon type weakness calculator",
    "pokemon fusion weakness calculator",
    "pokemon type resistance chart",
    "dual type calculator",
  ],
});

export default function TypeWeaknessLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
