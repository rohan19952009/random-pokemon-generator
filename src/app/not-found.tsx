import Link from "next/link";
import { Terminal, Sparkles, Dna, Wrench, Gamepad2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container mx-auto px-6 py-24 max-w-2xl text-center">
      <div className="glass-card p-10 md:p-14 border-lab-accent/20">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lab-accent/30 bg-lab-accent/5 mb-6">
          <Terminal className="w-3.5 h-3.5 text-lab-accent" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lab-accent">
            Signal 404 // Route Not Found
          </span>
        </div>

        <h1 className="text-4xl md:text-5xl font-black text-lab-text tracking-tighter uppercase mb-4 italic">
          Wild MissingNo. <span className="text-lab-accent text-glow">Appeared!</span>
        </h1>

        <p className="text-lab-text-muted text-base mb-10 leading-relaxed">
          That Pokédex Lab page does not exist or moved. Jump back into one of our active tools or generators below.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-black uppercase tracking-wider">
          <Link
            href="/"
            prefetch={false}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-lab-accent text-lab-bg hover:shadow-[0_0_25px_rgba(0,242,255,0.4)] transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Random Generator
          </Link>
          <Link
            href="/tools/fusion-generator"
            prefetch={false}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/5 border border-lab-accent/30 text-lab-accent hover:bg-lab-accent/10 transition-all"
          >
            <Dna className="w-4 h-4" />
            Fusion Generator
          </Link>
          <Link
            href="/tools"
            prefetch={false}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/5 border border-white/10 text-lab-text hover:border-lab-accent/40 transition-all"
          >
            <Wrench className="w-4 h-4" />
            All Tools
          </Link>
          <Link
            href="/games"
            prefetch={false}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/5 border border-white/10 text-lab-text hover:border-lab-accent/40 transition-all"
          >
            <Gamepad2 className="w-4 h-4" />
            Pokémon Games
          </Link>
        </div>
      </div>
    </div>
  );
}
