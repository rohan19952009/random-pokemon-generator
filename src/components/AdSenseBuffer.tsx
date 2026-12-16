"use client";

import { Info } from "lucide-react";

interface AdSenseBufferProps {
  id: string;
  height?: string;
  className?: string;
  label?: string;
}

/**
 * AdSenseBuffer Component
 * Prevents Layout Shift (CLS) by reserving exact pixel height for AdSense units.
 */
export function AdSenseBuffer({
  id,
  height = "280px",
  className = "",
  label = "Sponsored Lab Signature",
}: AdSenseBufferProps) {
  return (
    <aside
      aria-label={label}
      className={`relative w-full overflow-hidden glass-card border-lab-accent/10 my-12 ${className}`}
      style={{ minHeight: height }}
    >
      {/* Decorative Grid Background */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] bg-[size:20px_20px]" />

      {/* Ad Label */}
      <div className="absolute top-0 right-0 px-3 py-1 bg-white/5 border-b border-l border-white/10 rounded-bl-xl text-[9px] font-black uppercase tracking-widest text-slate-400 select-none">
        {label}
      </div>

      {/* Internal Ad Rendering Node */}
      <div className="flex items-center justify-center h-full min-h-[inherit]">
        <div id={id} className="adsbygoogle-container w-full h-full flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <Info className="w-5 h-5 text-lab-accent" />
            <span className="text-[10px] uppercase font-black tracking-widest">
              Telemetry Buffer
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
