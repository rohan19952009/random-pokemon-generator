import type { Metadata } from "next";
import Link from "next/link";
import { Award, FileCheck2, ShieldAlert } from "lucide-react";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Credits, Data Sources & Fan-Site Attribution",
  description:
    "Review PokéAPI dataset sources, Infinite Fusion community sprite attribution, official trademark disclaimer, and artwork credit or removal procedures.",
  path: "/credits",
  ogTitle: "Credits & Attribution | Random Pokemon Generator",
});

export default function CreditsPage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Credits & Attribution", path: "/credits" },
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
        <span className="text-lab-accent font-bold">Credits &amp; Attribution</span>
      </nav>

      <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter italic text-lab-text mb-4">
        Credits &amp; <span className="text-lab-accent text-glow">Attribution</span>
      </h1>
      <p className="text-lab-text-muted text-base leading-relaxed mb-10">
        Transparency on where our National Pokédex data, sprites, and community artwork originate—plus clear fan-site disclosures and correction workflows.
      </p>

      <div className="space-y-8">
        <section className="glass-card p-6 md:p-8 border-amber-400/30 space-y-3">
          <h2 className="text-lg font-black text-amber-300 uppercase tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" />
            <span>Independent Fan-Site Disclaimer</span>
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            Random Pokemon Generator (<strong className="text-lab-text">randompokemongenerator.info</strong>) is an unofficial, fan-created utility website. It is <strong>not</strong> affiliated with, endorsed by, sponsored by, or officially connected to Nintendo Co., Ltd., Game Freak Inc., Creatures Inc., or The Pokémon Company International. Pokémon character names, sprites, types, and statistical formulas remain the intellectual property of their respective owners.
          </p>
        </section>

        <section className="glass-card p-6 md:p-8 border-white/10 space-y-4">
          <h2 className="text-lg font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-lab-accent" />
            <span>Pokédex Data &amp; Artwork Sources</span>
          </h2>
          <ul className="space-y-3 text-sm text-slate-200 list-disc pl-5">
            <li>
              <strong>PokéAPI v2:</strong> Base stats, species types, generation taxonomy, Abilities, and official Ken Sugimori-style transparent artwork for all 1,025 National Pokédex species.
            </li>
            <li>
              <strong>Infinite Fusion Community Pixel Sprites:</strong> Hand-crafted community custom sprites are served from our CORS sprite vault solely for species pairs belonging to the mapped 494 Infinite Fusion base set. This web generator is an independent browser tool and does not alter local save files of the downloadable PC game.
            </li>
            <li>
              <strong>Client-Side Canvas Synthesis:</strong> Dynamic cross-generation hybrids (including Gen 8 &amp; Gen 9 species) are composited on the user&apos;s browser canvas on demand.
            </li>
          </ul>
        </section>

        <section className="glass-card p-6 md:p-8 border-white/10 space-y-3">
          <h2 className="text-lg font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-lab-accent" />
            <span>Artist Credit Corrections &amp; Removal Requests</span>
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            We respect sprite creators and copyright holders. If you created a sprite or official asset and would like updated attribution or prompt removal from our vault, please submit details on our{" "}
            <Link href="/contact" prefetch={false} className="text-lab-accent underline font-bold">
              Contact &amp; Requests page
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
