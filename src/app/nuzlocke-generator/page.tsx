import type { Metadata } from "next";
import Link from "next/link";
import { Shield } from "lucide-react";
import PresetRollerClient from "@/components/PresetRollerClient";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Nuzlocke Pokémon Generator — Encounters & Rules",
  description:
    "Roll rule-compliant Nuzlocke encounters across Gen 1–9 with automatic Legendary exclusion, Hardcore Nuzlocke rules, and 1-click Team Planner export.",
  path: "/nuzlocke-generator",
  ogTitle: "Nuzlocke Pokémon Generator (Gen 1–9)",
  keywords: [
    "nuzlocke pokemon generator",
    "pokemon nuzlocke team generator",
    "nuzlocke encounter roller",
    "hardcore nuzlocke rules",
  ],
});

export default function NuzlockeGeneratorPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Nuzlocke Pokémon Encounter Generator",
      url: "https://randompokemongenerator.info/nuzlocke-generator",
      applicationCategory: "GameApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Nuzlocke Generator", path: "/nuzlocke-generator" },
    ]),
  ];

  return (
    <div className="container mx-auto px-4 md:px-8 py-12 md:py-16 max-w-6xl space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300">
        <Link href="/" prefetch={false} className="hover:text-lab-accent">Home</Link>
        <span>/</span>
        <span className="text-lab-accent font-bold">Nuzlocke Generator</span>
      </nav>

      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
          <Shield className="w-3.5 h-3.5" /> Challenge Run Preset · Gen 1–9
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-lab-text tracking-tight uppercase italic">
          Nuzlocke Pokémon <span className="text-lab-accent">Generator</span>
        </h1>
        <p className="text-lab-text-muted max-w-3xl text-base md:text-lg leading-relaxed">
          Roll balanced random encounters or a randomized 6-slot Nuzlocke draft without overpowered Legendary or Mythical spoilers. Save catches to your Lab Team Bar or export straight to Pokémon Showdown.
        </p>
      </header>

      <PresetRollerClient mode="nuzlocke" initialIds={[25, 59, 130, 282, 448, 823]} />

      <article className="glass-card p-6 md:p-8 border-white/10 space-y-6">
        <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight">
          Standard vs. Hardcore Nuzlocke Rules &amp; Weakness Patching Example
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-200 leading-relaxed">
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-2">
            <h3 className="font-black text-lab-accent uppercase text-xs tracking-wider">Core Ruleset</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>Catch only the first wild encounter per named route or area.</li>
              <li>Nickname every Pokémon to build attachment across the run.</li>
              <li>Any fainted Pokémon is boxed permanently (Permadeath clause).</li>
              <li>Optional Dupes Clause: reroll evolution lines already owned.</li>
            </ul>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-2">
            <h3 className="font-black text-lab-accent uppercase text-xs tracking-wider">Worked Run Example</h3>
            <p className="text-slate-300">
              Rolling <strong>Arcanine</strong> (Fire) plus <strong>Gyarados</strong> (Water/Flying) leaves an Electric vulnerability (4× on Gyarados). Adding a rolled Ground or Steel pivot such as <strong>Excadrill</strong> or <strong>Corviknight</strong> closes that gap cleanly—verify your full 6-slot coverage inside our{" "}
              <Link href="/tools/team-planner" prefetch={false} className="text-lab-accent underline font-bold">
                Team Planner
              </Link>{" "}
              and{" "}
              <Link href="/tools/type-weakness" prefetch={false} className="text-lab-accent underline font-bold">
                Type Weakness Calculator
              </Link>
              .
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
