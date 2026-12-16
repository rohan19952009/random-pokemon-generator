import type { Metadata } from "next";
import Link from "next/link";
import { Zap } from "lucide-react";
import PresetRollerClient from "@/components/PresetRollerClient";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Random Starter Pokémon Generator — All 27 Gen 1–9 Starters",
  description:
    "Roll a random Starter Pokémon or regional Grass/Fire/Water trio across Kanto (#0001) through Paldea (#0912) with base stats and team tools.",
  path: "/starter-pokemon-generator",
  ogTitle: "Random Starter Pokémon Generator (Gen 1–9)",
  keywords: [
    "random starter pokemon generator",
    "pokemon starter wheel",
    "all starter pokemon gen 1 to 9",
  ],
});

export default function StarterGeneratorPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Random Starter Pokémon Generator",
      url: "https://randompokemongenerator.info/starter-pokemon-generator",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Starter Generator", path: "/starter-pokemon-generator" },
    ]),
  ];

  return (
    <div className="container mx-auto px-4 md:px-8 py-12 md:py-16 max-w-6xl space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300">
        <Link href="/" prefetch={false} className="hover:text-lab-accent">Home</Link>
        <span>/</span>
        <span className="text-lab-accent font-bold">Starter Generator</span>
      </nav>

      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
          <Zap className="w-3.5 h-3.5" /> 27 First-Partner Starters · 9 Regions
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-lab-text tracking-tight uppercase italic">
          Random Starter <span className="text-lab-accent">Pokémon Generator</span>
        </h1>
        <p className="text-lab-text-muted max-w-3xl text-base md:text-lg leading-relaxed">
          Roll 1 random starter for your next playthrough, draft 3 starters for a custom rival trio, or filter strictly by region from 1996 Kanto through Scarlet &amp; Violet&apos;s Paldea.
        </p>
      </header>

      <PresetRollerClient mode="starter" initialIds={[1, 4, 7]} />

      <article className="glass-card p-6 md:p-8 border-white/10 space-y-4 text-sm text-slate-300 leading-relaxed">
        <h2 className="text-2xl font-black text-lab-text uppercase tracking-tight">
          Why the Grass / Fire / Water Starter Core Works
        </h2>
        <p>
          Every main-series trio forms an exact rock-paper-scissors triangle (Grass → Water → Fire → Grass) covering three of the best neutral attacking types. Browse regional context in our{" "}
          <Link href="/generations/gen-1-kanto" prefetch={false} className="text-lab-accent underline font-bold">
            Gen 1 Kanto Hub
          </Link>{" "}
          or{" "}
          <Link href="/generations/gen-9-paldea" prefetch={false} className="text-lab-accent underline font-bold">
            Gen 9 Paldea Hub
          </Link>
          , or verify a full squad around your starter in{" "}
          <Link href="/nuzlocke-generator" prefetch={false} className="text-lab-accent underline font-bold">
            Nuzlocke Generator
          </Link>
          .
        </p>
      </article>
    </div>
  );
}
