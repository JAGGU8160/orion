"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { MoonPhase } from "@/lib/insights";
import type { CelestialEvent } from "@/lib/events";

const PLANET_GLYPH: Record<string, string> = {
  Sun: "☉", Moon: "☾", Mercury: "☿", Venus: "♀",
  Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "♅", Neptune: "♆"
};

function daysUntil(iso: string): string {
  const d = Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000);
  if (d <= 0) return "today";
  if (d === 1) return "tomorrow";
  return `in ${d} days`;
}

export default function HeroSection({
  storyCount,
  moon,
  observationQuality,
  visiblePlanets,
  viewingTime,
  nextEvent,
}: {
  storyCount: number;
  moon: MoonPhase;
  observationQuality: { score: number; reason: string };
  visiblePlanets: { name: string; altitude: number }[];
  viewingTime: string | null;
  nextEvent: CelestialEvent | null;
}) {
  const [today, setToday] = useState({ long: "", short: "" });

  useEffect(() => {
    const d = new Date();
    setToday({
      long: d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }),
      short: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
    });
  }, []);

  return (
    <div className="relative z-10 pt-24 pb-10 sm:pt-32 sm:pb-14">
      <div className="container mx-auto px-5 max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 lg:items-stretch">

          {/* LEFT: brand + daily overview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-center"
          >
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.25em] mb-5 text-ink-muted">
              <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "rgb(var(--neon-cyan))" }} />
              <span className="sm:hidden">Daily overview · {today.short || "—"}</span>
              <span className="hidden sm:inline">Daily overview · {today.long || "—"}</span>
            </div>

            <h1 className="font-display text-[36px] sm:text-5xl md:text-[54px] font-bold leading-[1.05] tracking-tight">
              <span className="text-ink">Look up. </span>
              <span className="neon-text">Understand the universe.</span>
            </h1>

            <p className="mt-4 max-w-lg text-base text-ink-muted leading-relaxed">
              Celestial events, discoveries and telescope images, chosen for people who watch the night sky.
            </p>

            <ul className="mt-6 space-y-3 text-[15px]">
              <li className="flex items-start gap-3">
                <span aria-hidden className="text-lg leading-6">{moon.emoji}</span>
                <span className="text-ink">
                  <span className="font-semibold">{moon.name}</span>
                  <span className="text-ink-muted"> · {moon.illumination}% of the disc lit tonight</span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span aria-hidden className="text-lg leading-6">🔭</span>
                <span className="text-ink">
                  <span className="font-semibold">{storyCount} astronomy {storyCount === 1 ? "story" : "stories"}</span>
                  <span className="text-ink-muted"> selected from reputable sources</span>
                </span>
              </li>
              {nextEvent && (
                <li className="flex items-start gap-3">
                  <span aria-hidden className="text-lg leading-6">📅</span>
                  <span className="text-ink">
                    <span className="font-semibold">Next: {nextEvent.title}</span>
                    <span className="text-ink-muted"> · {daysUntil(nextEvent.date)}</span>
                  </span>
                </li>
              )}
            </ul>

            <div className="mt-7">
              <a
                href="#stories"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold border transition-colors"
                style={{
                  color: "rgb(var(--neon-cyan))",
                  borderColor: "rgb(var(--neon-cyan) / 0.5)",
                  background: "rgb(var(--neon-cyan) / 0.08)",
                }}
              >
                Read today&apos;s stories <span aria-hidden>↓</span>
              </a>
            </div>
          </motion.div>

          {/* RIGHT: Sky Tonight */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="card p-6 sm:p-7 flex flex-col"
            id="sky"
          >
            <div className="flex items-center justify-between mb-5">
              <span className="text-[11px] font-mono uppercase tracking-[0.22em]" style={{ color: "rgb(var(--cat-sky))" }}>
                Sky Tonight
              </span>
              <span className="text-[11px] font-mono text-ink-muted">22°N · 71°E · Gujarat</span>
            </div>

            <div className="flex items-center gap-5">
              <CompactMoonViz moon={moon} />
              <div className="flex-1 min-w-0">
                <div className="font-display text-2xl font-semibold text-ink leading-tight">{moon.name}</div>
                <div className="text-sm text-ink-muted mt-1 tabular-nums">
                  {moon.illumination}% illuminated · {moon.age} days since new
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted mb-1.5">
                Stargazing conditions
              </div>
              <MiniQuality score={observationQuality.score} />
              <p className="mt-2 text-sm text-ink-muted leading-snug">{observationQuality.reason}</p>
            </div>

            <div className="mt-6 pt-5 border-t border-bg-border flex-1">
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted mb-2.5">
                Planets above the horizon
              </div>
              {visiblePlanets.length > 0 ? (
                <ul className="flex flex-wrap gap-x-5 gap-y-2">
                  {visiblePlanets.slice(0, 5).map((p) => (
                    <li key={p.name} className="flex items-center gap-1.5 text-sm text-ink">
                      <span className="font-mono" style={{ color: "rgb(var(--neon-cyan))" }}>{PLANET_GLYPH[p.name] || "✦"}</span>
                      <span>{p.name}</span>
                      <span className="font-mono text-ink-muted tabular-nums text-xs">{p.altitude}°</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted">Tonight&apos;s planet positions are not available right now.</p>
              )}
              {viewingTime && (
                <p className="mt-3 text-sm text-ink-muted">
                  Best viewing: <span className="text-ink font-medium">{viewingTime}</span>
                </p>
              )}
            </div>
          </motion.div>

        </div>
      </div>
    </div>
  );
}

/* ─── Moon visualisation ─────────────────────────────────── */
function CompactMoonViz({ moon }: { moon: MoonPhase }) {
  const illumPct = moon.illumination / 100;
  const r = 30;
  const shadowOffset = (1 - illumPct) * 2 * r * (moon.waxing ? -1 : 1);

  return (
    <div className="w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] shrink-0">
      <svg viewBox="-40 -40 80 80" className="w-full h-full" role="img" aria-label={`${moon.name}, ${moon.illumination}% illuminated`}>
        <defs>
          <radialGradient id="cmoon-sky" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="65%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <radialGradient id="cmoon-surface" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#fafaf9" />
            <stop offset="55%" stopColor="#d4d4d8" />
            <stop offset="100%" stopColor="#52525b" />
          </radialGradient>
        </defs>
        <circle cx="0" cy="0" r="36" fill="url(#cmoon-sky)" stroke="rgb(var(--bg-border))" strokeWidth="1" strokeOpacity="0.7" />
        <circle cx="-24" cy="-16" r="0.7" fill="#fff" opacity="0.8" />
        <circle cx="22" cy="-26" r="0.5" fill="#fff" opacity="0.55" />
        <circle cx="28" cy="12" r="0.6" fill="#fff" opacity="0.7" />
        <circle cx="-26" cy="18" r="0.4" fill="#fff" opacity="0.45" />
        <clipPath id="cmoon-clip">
          <circle cx="0" cy="0" r="36" />
        </clipPath>
        <g clipPath="url(#cmoon-clip)">
          <circle cx="0" cy="0" r={r} fill="url(#cmoon-surface)" />
          <ellipse cx={shadowOffset} cy="0" rx={r * 0.98} ry={r} fill="#0a0e1f" opacity="0.94" />
          <circle cx="-9" cy="-5" r="3.2" fill="rgba(82,82,91,0.4)" />
          <circle cx="5" cy="7" r="2.2" fill="rgba(82,82,91,0.32)" />
        </g>
      </svg>
    </div>
  );
}

/* ─── Observation-quality bar ────────────────────────────── */
function MiniQuality({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-display text-2xl font-bold text-ink tabular-nums leading-none">{score}</span>
      <span className="text-[11px] font-mono text-ink-muted">/10</span>
      <div className="flex-1 h-1.5 bg-bg-border rounded-full overflow-hidden ml-1">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score * 10}%` }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{ background: "linear-gradient(90deg, rgb(var(--neon-cyan)), rgb(var(--neon-violet)))" }}
        />
      </div>
    </div>
  );
}
