import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon IV Calculator — Individual Values Checker",
  description:
    "Estimate hidden Individual Values (0–31) from level, nature, EVs, and in-game stats across HP, Attack, Defense, Sp. Atk, Sp. Def, and Speed.",
  path: "/tools/iv-calculator",
  ogTitle: "Pokémon IV Calculator",
  keywords: [
    "pokemon iv calculator",
    "individual values pokemon",
    "pokemon iv checker",
    "pokemon stats calculator",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
