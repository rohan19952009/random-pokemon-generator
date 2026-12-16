import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, Cpu, Layers } from "lucide-react";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "How Pokémon Fusion Works — Exact Formulas & Sprites",
  description:
    "Transparent documentation covering the 2/3 Head + 1/3 Body stat weights, type inheritance, Infinite Fusion Vault sprites, and Gen 1–9 Canvas Fusion engine.",
  path: "/how-it-works",
  ogTitle: "How Pokémon Fusion & Stats Work",
});

export default function HowItWorksPage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "How Fusion Works", path: "/how-it-works" },
  ]);

  return (
    <main className="container mx-auto px-4 md:px-8 py-16 md:py-24 max-w-4xl min-h-[80vh]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300 mb-6">
        <Link href="/" prefetch={false} className="hover:text-lab-accent">
          Home
        </Link>
        <span>/</span>
        <span className="text-lab-accent font-bold">How Fusion Works</span>
      </nav>

      <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter italic text-lab-text mb-4">
        How Pokémon Fusion <span className="text-lab-accent text-glow">Works</span>
      </h1>
      <p className="text-lab-text-muted text-base md:text-lg leading-relaxed mb-10">
        Random Pokemon Generator calculates combinations across all <strong>1,025 National Pokédex species</strong> (1,050,625 ordered combinations including self-fusions, or 1,049,600 unique cross-species pairs). Below is our exact, verifiable calculation and rendering specification.
      </p>

      <div className="space-y-8">
        <section className="glass-card p-6 md:p-8 border-lab-accent/20 space-y-4">
          <h2 className="text-xl font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
            <Calculator className="w-5 h-5 text-lab-accent" />
            <span>1. Weighted Head &amp; Body Stat Formula</span>
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            Every fusion assigns asymmetric weights between the <strong>Head</strong> species and the <strong>Body</strong> species, rounded down cleanly:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4">
              <p className="font-black text-lab-accent uppercase mb-2">Head-Governed Stats (2/3 Head + 1/3 Body)</p>
              <ul className="space-y-1 font-mono text-slate-200">
                <li>HP = floor((2 × Head.HP + Body.HP) / 3)</li>
                <li>Sp. Atk = floor((2 × Head.SpA + Body.SpA) / 3)</li>
                <li>Sp. Def = floor((2 × Head.SpD + Body.SpD) / 3)</li>
              </ul>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4">
              <p className="font-black text-lab-accent uppercase mb-2">Body-Governed Stats (2/3 Body + 1/3 Head)</p>
              <ul className="space-y-1 font-mono text-slate-200">
                <li>Attack = floor((2 × Body.Atk + Head.Atk) / 3)</li>
                <li>Defense = floor((2 × Body.Def + Head.Def) / 3)</li>
                <li>Speed = floor((2 × Body.Spe + Head.Spe) / 3)</li>
              </ul>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong>Worked Example:</strong> In{" "}
            <Link href="/fusion/pikachu/charizard" prefetch={false} className="text-lab-accent underline">
              Pikachu + Charizard (Pikazard)
            </Link>
            , Pikachu dominates Special stats while Charizard supplies higher Speed (96) and bulk. Swapping to{" "}
            <Link href="/fusion/charizard/pikachu" prefetch={false} className="text-lab-accent underline">
              Charizard + Pikachu (Charichu)
            </Link>{" "}
            shifts primary typing to Fire/Electric and moves Charizard&apos;s higher Special Attack (90) to the 2/3 weight.
          </p>
        </section>

        <section className="glass-card p-6 md:p-8 border-white/10 space-y-4">
          <h2 className="text-xl font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-lab-accent" />
            <span>2. Elemental Type Inheritance</span>
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            The fusion inherits its <strong>Primary Type</strong> from the Head Pokémon&apos;s first type and its <strong>Secondary Type</strong> from the Body Pokémon&apos;s secondary type (or the Body&apos;s primary type if the Body only has one type). Duplicate types collapse automatically into a single monotype.
          </p>
        </section>

        <section className="glass-card p-6 md:p-8 border-white/10 space-y-4">
          <h2 className="text-xl font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
            <Cpu className="w-5 h-5 text-lab-accent" />
            <span>3. Visual Rendering Pipeline Across Gen 1–9</span>
          </h2>
          <ul className="space-y-2 text-sm text-slate-200 list-disc pl-5">
            <li>
              <strong>Tier 1 (Community Custom Sprites):</strong> When both parents belong to the 494 species mapped to Infinite Fusion IDs, custom community pixel sprites load first with selectable A/B/C variants where available.
            </li>
            <li>
              <strong>Tier 2 (Autogenerated IF Sprite Fallback):</strong> Uses pre-spliced sprite assets for matched base IDs lacking a community variant.
            </li>
            <li>
              <strong>Tier 3 (Real-Time Client Canvas Fusion Engine):</strong> Covers all remaining Gen 1–9 species (including Gen 8 Galar/Hisui and Gen 9 Paldea) via cranial/torso alignment, 5-cluster K-Means palette transfer, and optional Anime Cel, Pixel, Palette Form, and Crystal Split modes.
            </li>
          </ul>
          <p className="text-xs text-slate-300">
            Independent web calculator documentation: review{" "}
            <Link href="/credits" prefetch={false} className="text-lab-accent underline">
              artist attribution &amp; licensing disclosures
            </Link>{" "}
            or launch the{" "}
            <Link href="/tools/fusion-generator" prefetch={false} className="text-lab-accent underline">
              interactive Fusion Generator
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
