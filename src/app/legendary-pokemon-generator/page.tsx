import type { Metadata } from "next";
import Link from "next/link";
import { Crown } from "lucide-react";
import PresetRollerClient from "@/components/PresetRollerClient";
import { FUSION_SPECIES } from "@/lib/fusion-engine";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Random Legendary & Mythical Pokémon Generator",
  description:
    "Roll random Legendary, Sub-Legendary, Mythical, and Box Legendary Pokémon from Kanto (#0144 Articuno) to Paldea (#1025 Pecharunt).",
  path: "/legendary-pokemon-generator",
  ogTitle: "Legendary & Mythical Pokémon Generator",
  keywords: [
    "random legendary pokemon generator",
    "random mythical pokemon generator",
    "all legendary pokemon gen 1 to 9",
  ],
});

export default function LegendaryGeneratorPage() {
  const legCount = FUSION_SPECIES.filter((s) => s.isLegendary).length;
  const mythCount = FUSION_SPECIES.filter((s) => s.isMythical).length;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Random Legendary Pokémon Generator",
      url: "https://randompokemongenerator.info/legendary-pokemon-generator",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Legendary Generator", path: "/legendary-pokemon-generator" },
    ]),
  ];

  return (
    <div className="container mx-auto px-4 md:px-8 py-12 md:py-16 max-w-6xl space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300">
        <Link href="/" prefetch={false} className="hover:text-lab-accent">Home</Link>
        <span>/</span>
        <span className="text-lab-accent font-bold">Legendary Generator</span>
      </nav>

      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
          <Crown className="w-3.5 h-3.5" /> {legCount} Legendary · {mythCount} Mythical Species
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-lab-text tracking-tight uppercase italic">
          Random Legendary <span className="text-lab-accent">Pokémon Generator</span>
        </h1>
        <p className="text-lab-text-muted max-w-3xl text-base md:text-lg leading-relaxed">
          Roll exclusively from verified Legendary and Mythical Pokémon across Generations 1–9—from Kanto&apos;s Legendary Birds and Mewtwo to Paldea&apos;s Treasures of Ruin, Koraidon, Miraidon, and Pecharunt.
        </p>
      </header>

      <PresetRollerClient mode="legendary" initialIds={[150, 249, 384, 493, 888, 1008]} />

      <article className="glass-card p-6 md:p-8 border-white/10 space-y-4 text-sm text-slate-300 leading-relaxed">
        <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight">
          Preparing for High-BST Legendary Captures
        </h2>
        <p>
          Classic Box Legendaries frequently carry base catch rates of <code>3</code> or <code>10</code>. Using False Swipe (1 HP) alongside Sleep and switching from an Ultra Ball (2×) to a Dusk Ball at night (3×) or Timer Ball after turn 10 raises first-throw odds substantially. Test exact encounter probabilities in our{" "}
          <Link href="/tools/catch-rate" prefetch={false} className="text-lab-accent underline font-bold">
            Catch Rate Calculator
          </Link>{" "}
          or explore Dragon powerhouses in the{" "}
          <Link href="/types/dragon" prefetch={false} className="text-lab-accent underline font-bold">
            Dragon Type Hub
          </Link>
          .
        </p>
      </article>
    </div>
  );
}
