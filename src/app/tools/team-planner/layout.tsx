import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Pokémon Team Planner — 6-Slot Builder & Coverage",
  description:
    "Build and balance a 6-Pokémon roster with instant offensive type coverage, defensive weaknesses, and random squad rolling.",
  path: "/tools/team-planner",
  ogTitle: "Pokémon Team Planner & Coverage Analyzer",
  keywords: [
    "pokemon team planner",
    "pokemon team builder",
    "pokemon type coverage analyzer",
    "random pokemon team",
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
