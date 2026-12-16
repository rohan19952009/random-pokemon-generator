import Image from "next/image";
import Link from "next/link";

export default function GlobalFooter() {
  return (
    <footer className="bg-lab-bg/50 border-t border-lab-border py-16 px-6 mt-auto relative overflow-hidden">
      <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-lab-accent/20 to-transparent" />

      <div className="container mx-auto relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-16">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" prefetch={false} className="group inline-block mb-6">
              <Image
                src="/logo-v2.webp"
                alt="Random Pokemon Generator"
                width={64}
                height={64}
                className="h-16 w-16 object-contain opacity-90 group-hover:opacity-100 transition-opacity"
                loading="lazy"
              />
            </Link>
            <p className="text-sm font-bold text-lab-text-muted max-w-[220px] leading-relaxed">
              The complete <span className="text-lab-accent">Random Pokemon Generator</span> featuring Gen 1–9 fusions, type hubs, and training calculators.
            </p>
          </div>

          {/* Tools */}
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-lab-accent mb-6 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-lab-accent" />
              Advanced Tools
            </p>
            <div className="space-y-3">
              {[
                { name: "Random Generator", href: "/" },
                { name: "Fusion Generator (1,025)", href: "/tools/fusion-generator" },
                { name: "Team Planner", href: "/tools/team-planner" },
                { name: "Pokémon Compare", href: "/tools/compare" },
                { name: "IV Calculator", href: "/tools/iv-calculator" },
                { name: "Catch Rate Calc", href: "/tools/catch-rate" },
                { name: "Shiny Odds Calc", href: "/tools/shiny-odds" },
                { name: "Type Weakness Calc", href: "/tools/type-weakness" },
                { name: "Nickname Generator", href: "/tools/nickname-generator" },
                { name: "Favorite Picker", href: "/tools/favorite-picker" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="block text-sm font-bold text-lab-text-muted hover:text-lab-accent transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Pokédex Hubs & Games */}
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-lab-accent mb-6 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-lab-accent" />
              Pokédex &amp; Games
            </p>
            <div className="space-y-3">
              {[
                { name: "All 1,025 Pokémon", href: "/pokemon" },
                { name: "Fusion Encyclopedia", href: "/fusions" },
                { name: "Pikachu Fusions Hub", href: "/pokemon/pikachu/fusions" },
                { name: "Charizard Fusions Hub", href: "/pokemon/charizard/fusions" },
                { name: "Pikachu + Charizard", href: "/fusion/pikachu/charizard" },
                { name: "All 18 Pokémon Types", href: "/types" },
                { name: "All 9 Generations", href: "/generations" },
                { name: "Who's That Pokémon?", href: "/games/whos-that-pokemon" },
                { name: "Pokémon Wordle", href: "/games/pokemon-wordle" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="block text-sm font-bold text-lab-text-muted hover:text-lab-accent transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Foundation */}
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-lab-accent mb-6 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-lab-accent" />
              Terminal Access
            </p>
            <div className="space-y-3">
              {[
                { name: "About Station", href: "/about" },
                { name: "How Fusion Works", href: "/how-it-works" },
                { name: "Credits & Attribution", href: "/credits" },
                { name: "Contact & Corrections", href: "/contact" },
                { name: "Privacy Protocol", href: "/privacy-policy" },
                { name: "Service Terms", href: "/terms-of-service" },
                { name: "All Tools Hub", href: "/tools" },
                { name: "All Games Hub", href: "/games" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="block text-sm font-bold text-lab-text-muted hover:text-lab-accent transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-lab-border pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-[11px] text-lab-text-muted font-bold uppercase tracking-[0.2em]">
            © 2026 <span className="text-lab-accent">Random Pokemon Generator</span>
          </p>
          <p className="text-[11px] text-slate-400 italic font-medium text-center max-w-lg leading-relaxed">
            Pokémon and all related names are trademarks of Nintendo / Game Freak. Fan-driven technical project — not affiliated with official entities.
          </p>
        </div>
      </div>
    </footer>
  );
}
