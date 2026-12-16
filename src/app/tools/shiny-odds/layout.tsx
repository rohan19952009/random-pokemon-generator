import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Shiny Odds Calculator — All Hunting Methods",
  description:
    "Calculate exact shiny Pokémon hunting odds for Masuda Method, Shiny Charm, Gen 9 Mass Outbreaks, SOS Chaining, and full-odds resets.",
  path: "/tools/shiny-odds",
  ogTitle: "Pokémon Shiny Odds Calculator",
  keywords: [
    "pokemon shiny odds",
    "shiny hunting calculator",
    "masuda method odds",
    "shiny charm calculator",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
