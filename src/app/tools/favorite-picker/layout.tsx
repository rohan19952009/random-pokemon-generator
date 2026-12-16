import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Favorite Picker — Vote Across All Species",
  description:
    "Swipe and vote across random Pokémon from all 9 generations to rank your top favorites list in your browser.",
  path: "/tools/favorite-picker",
  ogTitle: "Pokémon Favorite Picker",
  keywords: [
    "pokemon favorite picker",
    "pick favorite pokemon",
    "pokemon ranking tool",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
