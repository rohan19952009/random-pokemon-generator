import { Metadata } from "next";
import Link from "next/link";
import { Activity, Info, Shield, Cpu, Target } from "lucide-react";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "About Random Pokemon Generator — Methodology & Team",
  description:
    "Learn how Random Pokemon Generator builds Gen 1–9 tools, calculates weighted Pokémon fusion stats, credits community sprite artists, and protects user privacy.",
  path: "/about",
  ogTitle: "About Random Pokemon Generator",
});

export default function About() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ]);
  return (
    <div className="container mx-auto px-6 py-24 max-w-4xl min-h-[80vh]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="flex items-center gap-3 mb-10">
        <div className="w-10 h-[1px] bg-lab-accent" />
        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter italic">About <span className="text-lab-accent text-glow">Pokédex Lab</span></h1>
      </div>

      <div className="space-y-16">
        <section className="glass-card p-8 md:p-12 relative overflow-hidden border-lab-accent/10">
          <div className="absolute top-0 right-0 p-6 opacity-5">
            <Info className="w-24 h-24" />
          </div>
          <p className="text-xl text-lab-text font-medium leading-relaxed italic border-l-2 border-lab-accent/30 pl-8">
            &ldquo;Random Pokemon Generator is a fast, client-side utility built to deliver verifiable Gen 1–9 Pokédex data, team rolling tools, and calculators for every trainer and challenge runner.&rdquo;
          </p>
        </section>
        
        <div className="grid md:grid-cols-2 gap-12">
          <section>
            <h2 className="flex items-center gap-3 text-sm font-black uppercase tracking-[0.3em] text-lab-accent mb-6 italic">
              <Target className="w-4 h-4" />
              Our Core Goal
            </h2>
            <p className="text-lab-text-muted leading-relaxed">
              Our mission is to provide Pokémon trainers, competitive players, and casual fans with professional-grade tools to enhance their experience. Whether you&apos;re running a Nuzlocke challenge or building a team for a friendly match, we deliver the most accurate Pokémon data available.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-3 text-sm font-black uppercase tracking-[0.3em] text-lab-accent mb-6 italic">
              <Cpu className="w-4 h-4" />
              Technical Excellence
            </h2>
            <p className="text-lab-text-muted leading-relaxed">
              Built with Next.js static generation and PokéAPI v2 datasets, this platform keeps teams, saved picks, and calculations fast directly in your browser without mandatory sign-ups.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-3 text-sm font-black uppercase tracking-[0.3em] text-lab-accent mb-6 italic">
              <Activity className="w-4 h-4" />
              Performance Standards
            </h2>
            <p className="text-lab-text-muted leading-relaxed">
              This website is optimized for speed. We use modern web technologies to ensure instant results, providing you with a smooth and responsive experience across all your devices.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-3 text-sm font-black uppercase tracking-[0.3em] text-lab-accent mb-6 italic">
              <Shield className="w-4 h-4" />
              Community Support
            </h2>
            <p className="text-lab-text-muted leading-relaxed">
              We continually refine our tools based on trainer feedback. Review our{" "}
              <Link href="/how-it-works" prefetch={false} className="text-lab-accent underline hover:text-lab-text">fusion formula methodology</Link>,{" "}
              <Link href="/credits" prefetch={false} className="text-lab-accent underline hover:text-lab-text">sprite credits &amp; fan-site disclosure</Link>, or reach us via our{" "}
              <Link href="/contact" prefetch={false} className="text-lab-accent underline hover:text-lab-text">contact page</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
