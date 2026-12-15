"use client";

interface ScanningOverlayProps {
  isVisible: boolean;
  message?: string;
}

export default function ScanningOverlay({
  isVisible,
  message = "EXTRACTING DATA...",
}: ScanningOverlayProps) {
  if (!isVisible) return null;

  return (
    <div className="absolute inset-0 z-40 overflow-hidden rounded-2xl md:rounded-3xl pointer-events-none">
      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-lab-bg/70" />

      {/* Scanning Beam */}
      <div className="scanning-line z-50" />

      {/* Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:20px_20px]" />

      {/* Status Message */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-2 h-2 rounded-full bg-lab-accent animate-pulse" />
            <span className="w-2 h-2 rounded-full bg-lab-accent animate-pulse" />
            <span className="w-2 h-2 rounded-full bg-lab-accent animate-pulse" />
          </div>
          <span className="text-[10px] font-black tracking-[0.3em] text-lab-accent text-glow uppercase animate-pulse">
            {message}
          </span>
        </div>
      </div>

      {/* Corner Decors */}
      <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-lab-accent/40" />
      <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-lab-accent/40" />
      <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-lab-accent/40" />
      <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-lab-accent/40" />
    </div>
  );
}
