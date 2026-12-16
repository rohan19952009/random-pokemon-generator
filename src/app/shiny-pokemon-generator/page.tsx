import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import PresetRollerClient from "@/components/PresetRollerClient";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Random Shiny Pokémon Generator — Artwork & Hunting Odds",
  description:
    "Roll random Shiny Pokémon artwork across all 1,025 Gen 1–9 species, save shiny hunt targets, and compare Masuda Method & Outbreak odds.",
  path: "/shiny-pokemon-generator",
  ogTitle: "Random Shiny Pokémon Generator (Gen 1–9)",
  keywords: [
    "random shiny pokemon generator",
    "shiny pokemon randomizer",
    "shiny hunt target picker",
  ],
});

export default function ShinyGeneratorPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Random Shiny Pokémon Generator",
      url: "https://randompokemongenerator.info/shiny-pokemon-generator",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Shiny Generator", path: "/shiny-pokemon-generator" },
    ]),
  ];

  return (
    <div className="container mx-auto px-4 md:px-8 py-12 md:py-16 max-w-6xl space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300">
        <Link href="/" prefetch={false} className="hover:text-lab-accent">Home</Link>
        <span>/</span>
        <span className="text-lab-accent font-bold">Shiny Generator</span>
      </nav>

      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
          <Sparkles className="w-3.5 h-3.5" /> Official Shiny Artwork Showcase · Gen 1–9
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-lab-text tracking-tight uppercase italic">
          Random Shiny <span className="text-lab-accent">Pokémon Generator</span>
        </h1>
        <p className="text-lab-text-muted max-w-3xl text-base md:text-lg leading-relaxed">
          Roll random Shiny hunt targets or art prompts across all 1,025 species with instant artwork previews and direct integration with our Shiny Odds probability calculator.
        </p>
      </header>

      <PresetRollerClient mode="shiny" initialIds={[6, 197, 282, 384, 658, 778]} />

      <article className="glass-card p-6 md:p-8 border-white/10 space-y-4 text-sm text-slate-300 leading-relaxed">
        <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight">
          Quick Gen 9 Shiny Hunting Probability Benchmarks
        </h2>
        <p>
          Standard modern games use a <strong>1/4,096</strong> base shiny rate. Unlocking the <strong>Shiny Charm</strong> raises wild encounter odds to ~1/1,365, Masuda Method breeding reaches <strong>1/512</strong> with the Charm, and clearing 60+ Pokémon in a Gen 9 Mass Outbreak with the Shiny Charm lifts encounter odds to roughly <strong>1/819</strong> (before Sparkling Power Lv. 3 Sandwich bonuses). Model your exact hunt encounter count in our{" "}
          <Link href="/tools/shiny-odds" prefetch={false} className="text-lab-accent underline font-bold">
            Shiny Odds Calculator
          </Link>
          .
        </p>
      </article>
    </div>
  );
}
