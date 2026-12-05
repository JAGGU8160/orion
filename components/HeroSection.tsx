"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { MoonPhase } from "@/lib/insights";
import type { CelestialEvent } from "@/lib/events";
import { moonPhases } from "@/lib/astro-math";
import MoonDisc from "./MoonDisc";
import StargazingScene from "./StargazingScene";
import { useSkyCalendar } from "./SkyCalendar";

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
  visiblePlanets: { name: string; altitude: number; bestTime?: string }[];
  viewingTime: string | null;
  nextEvent: CelestialEvent | null;
}) {
  const { open } = useSkyCalendar();
  const [today, setToday] = useState({ long: "", short: "" });
  const [next, setNext] = useState<{ full: Date; new: Date } | null>(null);

  useEffect(() => {
    const d = new Date();
    setToday({
      long: d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }),
      short: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
    });
    const now = new Date();
    const ph = moonPhases(now, new Date(now.getTime() + 35 * 86_400_000));
    const full = ph.find((p) => p.type === "full");
    const nw = ph.find((p) => p.type === "new");
    if (full && nw) setNext({ full: full.date, new: nw.date });
  }, []);

  return (
    <div className="relative z-10 pt-24 pb-10 sm:pt-32 sm:pb-14">
      <div className="container mx-auto px-5 max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 lg:items-stretch">

          {/* LEFT: animated stargazing scene with a short overview beside it */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:self-center"
          >
            <div
              className="relative overflow-hidden rounded-2xl border flex flex-col sm:flex-row lg:flex-col items-stretch"
              style={{
                background: "radial-gradient(120% 100% at 15% 0%, #16245a 0%, #0a1233 55%, #050816 100%)",
                borderColor: "rgb(var(--bg-border2))",
              }}
            >
              <StargazingScene className="w-full sm:w-[58%] lg:w-full h-auto shrink-0 self-end" />

              <div className="flex flex-col justify-center gap-2.5 px-4 pb-4 pt-1 sm:py-5 sm:pl-1 sm:pr-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-6 lg:py-5 min-w-0">
                <div className="flex flex-col gap-2.5 min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em]" style={{ color: "rgba(186,200,235,.8)" }}>
                  <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "#22d3ee" }} />
                  <span className="sm:hidden">{today.short || "—"}</span>
                  <span className="hidden sm:inline">{today.short || "—"}</span>
                </div>

                <h1 className="font-display text-[22px] sm:text-[24px] lg:text-[26px] font-bold leading-[1.1] tracking-tight text-white">
                  Look up.{" "}
                  <span style={{ background: "linear-gradient(90deg,#22d3ee,#a78bfa,#f472b6)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                    Understand the universe.
                  </span>
                </h1>

                </div>
                <div className="flex flex-col gap-2.5 min-w-0">
                <ul className="space-y-1 text-[12.5px] leading-snug" style={{ color: "rgba(214,224,248,.92)" }}>
                  <li><span aria-hidden>{moon.emoji}</span> <span className="font-semibold text-white">{moon.name}</span> · {moon.illumination}% lit</li>
                  <li><span aria-hidden>🔭</span> <span className="font-semibold text-white">{storyCount}</span> astronomy {storyCount === 1 ? "story" : "stories"} today</li>
                  {nextEvent && (
                    <li><span aria-hidden>📅</span> Next: <span className="font-semibold text-white">{nextEvent.title.replace(/ \(.*\)/, "")}</span> · {daysUntil(nextEvent.date)}</li>
                  )}
                </ul>

                <a
                  href="#stories"
                  className="self-start inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors hover:bg-white/10"
                  style={{ color: "#67e8f9", borderColor: "rgba(103,232,249,.5)", background: "rgba(34,211,238,.08)" }}
                >
                  Read today&apos;s stories <span aria-hidden>↓</span>
                </a>
                </div>
              </div>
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

            <button
              type="button"
              onClick={() => open("moon")}
              aria-label="Open the moon phase calendar"
              className="group flex items-center gap-5 text-left rounded-xl -m-2 p-2 transition-colors hover:bg-bg-border/40"
            >
              <MoonDisc
                illumination={moon.illumination}
                waxing={moon.waxing}
                elongation={moon.elongation}
                px={256}
                className="w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] shrink-0 transition-transform duration-500 group-hover:scale-105"
                label={`${moon.name}, ${moon.illumination}% illuminated`}
              />
              <span className="flex-1 min-w-0">
                <span className="block font-display text-2xl font-semibold text-ink leading-tight">{moon.name}</span>
                <span className="block text-sm text-ink-muted mt-1 tabular-nums">
                  {moon.illumination}% illuminated · {moon.age} days since new
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: "rgb(var(--neon-cyan))" }}>
                  Moon phase calendar <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                </span>
              </span>
            </button>

            {next && (
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                {[
                  { k: "Next full moon", d: next.full, icon: "🌕" },
                  { k: "Next new moon", d: next.new, icon: "🌑" },
                ].map((r) => (
                  <div key={r.k} className="rounded-lg border border-bg-border px-3 py-2">
                    <dt className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">{r.icon} {r.k}</dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {r.d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}
                      <span className="text-ink-muted font-normal"> · {daysUntil(r.d.toISOString())}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-6">
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted mb-1.5">
                Stargazing conditions
              </div>
              <MiniQuality score={observationQuality.score} />
              <p className="mt-2 text-sm text-ink-muted leading-snug">{observationQuality.reason}</p>
            </div>

            <div className="mt-6 pt-5 border-t border-bg-border flex-1">
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted mb-2.5">
                Planets tonight · highest in the dark
              </div>
              {visiblePlanets.length > 0 ? (
                <ul className="flex flex-wrap gap-x-5 gap-y-2">
                  {visiblePlanets.slice(0, 5).map((p) => (
                    <li key={p.name} className="flex items-center gap-1.5 text-sm text-ink">
                      <span className="font-mono" style={{ color: "rgb(var(--neon-cyan))" }}>{PLANET_GLYPH[p.name] || "✦"}</span>
                      <span>{p.name}</span>
                      <span className="font-mono text-ink-muted tabular-nums text-xs">{p.altitude}°{p.bestTime ? ` · ${p.bestTime}` : ""}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted">No bright planet climbs well above the horizon in the dark tonight.</p>
              )}
              {viewingTime && (
                <p className="mt-3 text-sm text-ink-muted">
                  Best viewing: <span className="text-ink font-medium">{viewingTime}</span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => open("events")}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border transition-colors hover:bg-neon-cyan/10"
              style={{ color: "rgb(var(--neon-cyan))", borderColor: "rgb(var(--neon-cyan) / 0.5)" }}
            >
              <span aria-hidden>📅</span> Open sky calendar
            </button>
          </motion.div>

        </div>
      </div>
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
