import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Nickname Generator — Creative Names by Type",
  description:
    "Generate creative, elemental-type nicknames for any of 1,025 Pokémon instantly with one-click copy and stats context.",
  path: "/tools/nickname-generator",
  ogTitle: "Pokémon Nickname Generator",
  keywords: [
    "pokemon nickname generator",
    "creative pokemon names",
    "nickname ideas pokemon",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
