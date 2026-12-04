"use client";

import { useEffect, useRef } from "react";
import { renderMoon } from "@/lib/moon-texture";

/**
 * The Moon as seen from Earth, lit from the Sun's real direction (see lib/moon-texture.ts).
 *  - `elongation` (Moon-Sun angle, 0 new / 90 first quarter / 180 full) is exact; if it is missing the
 *    phase is rebuilt from `illumination` and `waxing`.
 *  - `southern` turns the whole Moon 180 degrees, which is how it looks from the southern hemisphere.
 *  - `px` is the drawing resolution: use about twice the CSS size.
 */
export default function MoonDisc({
  illumination,
  waxing,
  elongation,
  southern = false,
  px = 256,
  glow = true,
  className = "",
  label,
}: {
  illumination: number;
  waxing: boolean;
  elongation?: number;
  southern?: boolean;
  px?: number;
  glow?: boolean;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const f = Math.min(1, Math.max(0, illumination / 100));
  const base = (Math.acos(1 - 2 * f) * 180) / Math.PI; // 0..180
  const e = elongation ?? (waxing ? base : 360 - base);

  useEffect(() => {
    if (ref.current) renderMoon(ref.current, px, e);
  }, [px, e]);

  const halo = Math.max(0, f - 0.02);
  return (
    <div
      className={`relative aspect-square ${className}`}
      style={glow ? { filter: `drop-shadow(0 0 ${6 + halo * 10}px rgba(206,222,255,${0.12 + halo * 0.4}))` } : undefined}
    >
      <canvas
        ref={ref}
        role="img"
        aria-label={label ?? `Moon, ${Math.round(illumination)}% illuminated`}
        className="block w-full h-full"
        style={southern ? { transform: "rotate(180deg)" } : undefined}
      />
    </div>
  );
}
