import type { Metadata } from "next";
import Link from "next/link";
import { Bug, Mail, ShieldCheck } from "lucide-react";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo-utils";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact, Bug Reports & Attribution Requests",
  description:
    "Report calculation bugs, broken sprite assets, data discrepancies, or submit artwork credit and removal requests to Random Pokemon Generator.",
  path: "/contact",
  ogTitle: "Contact | Random Pokemon Generator",
});

export default function ContactPage() {
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact" },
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
        <span className="text-lab-accent font-bold">Contact</span>
      </nav>

      <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter italic text-lab-text mb-4">
        Contact &amp; <span className="text-lab-accent text-glow">Corrections</span>
      </h1>
      <p className="text-lab-text-muted text-base leading-relaxed mb-10">
        Help keep our Pokémon tools accurate across all 1,025 species. Use the channels below for technical issues, calculation errors, or artwork attribution inquiries.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="glass-card p-6 border-lab-accent/20 space-y-3">
          <h2 className="text-lg font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
            <Mail className="w-5 h-5 text-lab-accent" />
            <span>Direct Operator Email</span>
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            For site feedback, artist attribution updates, DMCA/removal notices, or bug reports:
          </p>
          <p className="font-mono text-sm text-lab-accent font-bold">
            support@randompokemongenerator.info
          </p>
        </section>

        <section className="glass-card p-6 border-white/10 space-y-3">
          <h2 className="text-lg font-black text-lab-text uppercase tracking-tight flex items-center gap-2">
            <Bug className="w-5 h-5 text-lab-accent" />
            <span>What to Include in Bug Reports</span>
          </h2>
          <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
            <li>Exact page URL (for example, <code>/fusion/pikachu/charizard</code>).</li>
            <li>Selected Head, Body, and Synth Mode (Infinite Vault vs. Canvas mode).</li>
            <li>Device browser and screenshot of any broken sprite or stat mismatch.</li>
          </ul>
        </section>
      </div>

      <section className="glass-card p-6 border-white/10 mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-lab-accent shrink-0" />
          <span>All saved teams, history, and favorites are stored locally in your browser.</span>
        </div>
        <div className="flex gap-4 text-xs font-bold">
          <Link href="/privacy-policy" prefetch={false} className="text-lab-accent hover:underline">
            Privacy Policy
          </Link>
          <Link href="/credits" prefetch={false} className="text-lab-accent hover:underline">
            Credits
          </Link>
        </div>
      </section>
    </main>
  );
}
