"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useState } from "react";
import type { MoonPhase } from "@/lib/insights";
import type { CelestialEvent } from "@/lib/events";
import { moonPhases } from "@/lib/astro-math";
import { adjustQuality, type Weather } from "@/lib/weather";
import { gazingForDate, type GazingInfo } from "@/lib/moon-gazing";
import MoonDisc from "./MoonDisc";
import { HeroLand, HeroSky, LiveSky } from "./HeroScene";
import { useSkyCalendar } from "./SkyCalendar";

const PLANET_GLYPH: Record<string, string> = {
  Sun: "☉", Moon: "☾", Mercury: "☿", Venus: "♀",
  Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "♅", Neptune: "♆"
};

const IST_MS = 19_800_000;
/** "5:52 – 6:43 am": drop the first am/pm when both ends share it */
function shortRange(a: Date, b: Date): string {
  const x = istTime(a), y = istTime(b);
  const ap = (t: string) => t.slice(-2).toLowerCase();
  return ap(x) === ap(y) ? `${x.slice(0, -2).trim()}–${y}` : `${x} – ${y}`;
}
const istTime = (d: Date) =>
  d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).replace(/\s/g, " ");

/** Best Moon-watching window for the night in progress, or the coming one (Ahmedabad). */
function moonGazingNow(now: number, illumination: number): GazingInfo {
  const forDay = (t: number) => {
    const d = new Date(t + IST_MS);
    return gazingForDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), illumination);
  };
  // Before noon the night that started yesterday may still be running
  const last = forDay(now - 12 * 3_600_000);
  return last.window && last.window.end.getTime() > now ? last : forDay(now);
}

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
  // Gentle depth on scroll: the far sky lags behind the hills
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const skyY = useTransform(scrollY, [0, 700], [0, still ? 0 : 110]);
  const liveY = useTransform(scrollY, [0, 700], [0, still ? 0 : 55]);
  const [today, setToday] = useState({ long: "", short: "" });
  const [next, setNext] = useState<{ full: Date; new: Date } | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [gazing, setGazing] = useState<GazingInfo | null>(null);
  // Phones show a short summary of Sky Tonight; the rest opens on tap
  const [more, setMore] = useState(false);

  // Live weather over Ahmedabad (Open-Meteo, via /api/weather). If it fails the hero simply
  // shows no weather and the Moon-only score stands.
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/weather")
        .then((r) => (r.ok ? r.json() : null))
        .then((w) => { if (alive && w && typeof w.temperature === "number") setWeather(w as Weather); })
        .catch(() => {});
    load();
    const id = setInterval(load, 10 * 60_000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const quality = weather ? adjustQuality(observationQuality, weather.cloudTonight) : observationQuality;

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
    setGazing(moonGazingNow(now.getTime(), moon.illumination));
  }, [moon.illumination]);

  // Below md the scene is a fixed-height block with the card stacked under it; from md up it
  // fills the whole first screen, edge to edge, behind the navbar and the card.
  const SCENE = "absolute inset-x-0 top-0 h-[var(--scene-h)] md:h-full";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="hero-land relative z-10 overflow-hidden [--scene-h:clamp(430px,61svh,540px)] md:flex md:h-[100svh] md:min-h-[540px]"
      style={{ background: "var(--hero-ground)" }}
    >
      {/* clipped, so the drifting sky never shows under the card on phones */}
      <div className={SCENE + " overflow-hidden"}>
        <motion.div style={{ y: skyY }} className="absolute inset-0">
          <HeroSky />
        </motion.div>
      </div>

      <div className="container relative mx-auto w-full max-w-6xl md:flex md:px-5">
        <div className="w-full md:grid md:grid-cols-[minmax(0,1fr)_minmax(340px,40%)] md:gap-6">
          {/* LEFT: everything live sits here, clear of the card */}
          <div className="relative flex h-[var(--scene-h)] flex-col justify-between md:h-auto">
            {/* Live objects: from the screen's left edge to the card, horizon on the hill line */}
            <motion.div
              style={{ y: liveY }}
              className="absolute left-0 right-0 top-[104px] bottom-[calc(127px+(var(--scene-h)-165px)*0.34)] z-[5] md:left-[calc(-1*max(0px,(100vw-72rem)/2)-1.25rem)] md:top-[150px] md:bottom-[max(33.4%,16.67vw)]"
            >
              <LiveSky moon={moon} className="absolute inset-0" />
            </motion.div>

            <div className="hero-rise relative z-10 flex flex-wrap items-center gap-2 px-4 pt-[68px] md:px-0 md:pt-[100px]">
              <span
                className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-white backdrop-blur-sm"
                style={{ background: "rgba(8,12,32,.5)", border: "1px solid rgba(255,255,255,.18)" }}
              >
                <span className="hero-twinkle inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "#22d3ee" }} />
                <span className="sm:hidden">Ahmedabad</span>
                <span className="hidden sm:inline">Live sky · Ahmedabad</span>
                <span className="hidden sm:inline" style={{ color: "rgba(214,224,248,.8)" }}>· {today.short || "—"}</span>
              </span>
              {weather && (
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Humidity ${weather.humidity}% · wind ${weather.wind} km/h · visibility ${weather.visibilityKm} km. Weather data by Open-Meteo.com`}
                  className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-white backdrop-blur-sm transition-colors hover:bg-white/10"
                  style={{ background: "rgba(8,12,32,.5)", border: "1px solid rgba(255,255,255,.18)" }}
                >
                  <span aria-hidden>{weather.icon}</span>
                  {weather.temperature}°C · {weather.label}
                  <span className="hidden sm:inline"> · {weather.cloud}% cloud</span>
                  <span className="hidden sm:inline" style={{ color: "rgba(214,224,248,.7)" }}>· Open-Meteo</span>
                </a>
              )}
            </div>

            <div className="hero-rise hero-rise-2 relative z-10 max-w-[460px] px-4 pb-5 md:px-0 md:pb-10">
              <h1 className="font-display text-[26px] font-bold leading-[1.08] tracking-tight text-white sm:text-[30px] xl:text-[38px]">
                Look up.{" "}
                <span style={{ background: "linear-gradient(90deg,#22d3ee,#a78bfa,#f472b6)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                  Understand the universe.
                </span>
              </h1>
              <p className="mt-2 text-[12.5px] leading-snug md:text-sm" style={{ color: "rgba(214,224,248,.9)" }}>
                <span className="font-semibold text-white">{storyCount}</span> astronomy {storyCount === 1 ? "story" : "stories"} today
                {nextEvent && (
                  <> · Next: <span className="font-semibold text-white">{nextEvent.title.replace(/ \(.*\)/, "")}</span> {daysUntil(nextEvent.date)}</>
                )}
              </p>
              <a
                href="#stories"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors hover:bg-white/10"
                style={{ color: "#67e8f9", borderColor: "rgba(103,232,249,.55)", background: "rgba(34,211,238,.1)" }}
              >
                Read today&apos;s stories <span aria-hidden>↓</span>
              </a>
            </div>
          </div>

          {/* RIGHT: Sky Tonight as a glass panel; stacked below the scene on small screens */}
          <div className="hero-rise hero-rise-3 relative z-10 flex items-center px-3 pb-5 sm:px-5 md:min-h-0 md:px-0 md:pb-5 md:pt-[84px]" id="sky">
          <div className="hero-glass hero-card flex max-h-full w-full flex-col rounded-2xl p-4 sm:p-6 md:overflow-y-auto">
            <div className="hc-head flex items-center justify-between mb-3 md:mb-4">
              <span className="text-[11px] font-mono uppercase tracking-[0.22em]" style={{ color: "rgb(var(--cat-sky))" }}>
                Sky Tonight
              </span>
              <span className="text-[11px] font-mono text-ink-muted">22°N · 71°E · Gujarat</span>
            </div>

            <button
              type="button"
              onClick={() => open("moon")}
              aria-label="Open the moon phase calendar"
              className="group flex items-center gap-4 text-left rounded-xl -m-2 p-2 transition-colors hover:bg-bg-border/40 md:gap-5"
            >
              <MoonDisc
                illumination={moon.illumination}
                waxing={moon.waxing}
                elongation={moon.elongation}
                px={256}
                className="hc-moon w-[68px] h-[68px] md:w-[96px] md:h-[96px] xl:w-[112px] xl:h-[112px] shrink-0 transition-transform duration-500 group-hover:scale-105"
                label={`${moon.name}, ${moon.illumination}% illuminated`}
              />
              <span className="flex-1 min-w-0">
                <span className="block font-display text-xl font-semibold text-ink leading-tight md:text-2xl">{moon.name}</span>
                <span className="block text-[13px] text-ink-muted mt-0.5 tabular-nums md:mt-1 md:text-sm">
                  {moon.illumination}% illuminated · {moon.age} days since new
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold md:mt-2" style={{ color: "rgb(var(--neon-cyan))" }}>
                  Moon phase calendar <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                </span>
              </span>
            </button>

            {/* Phones: three facts at a glance, the rest behind one tap */}
            <div className="mt-3.5 grid grid-cols-3 gap-2 md:hidden">
              {[
                { k: "Stargazing", v: <>{quality.score}<span className="text-[10px] font-normal text-ink-muted">/10</span></> },
                { k: "Moon gazing", v: gazing?.window ? shortRange(gazing.window.start, gazing.window.end) : "Not tonight" },
                { k: "Planets", v: <>{visiblePlanets.length}<span className="text-[10px] font-normal text-ink-muted"> tonight</span></> },
              ].map((t) => (
                <div key={t.k} className="hero-tile rounded-xl px-2 py-2 text-center">
                  <div className="text-[9px] font-mono uppercase tracking-[0.12em] text-ink-muted">{t.k}</div>
                  <div className="mt-0.5 whitespace-nowrap text-[12.5px] font-semibold text-ink tabular-nums">{t.v}</div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMore((v) => !v)}
              aria-expanded={more}
              aria-controls="sky-more"
              className="mt-2.5 inline-flex items-center justify-center gap-1.5 self-center rounded-full px-3 py-1 text-xs font-semibold md:hidden"
              style={{ color: "rgb(var(--neon-cyan))" }}
            >
              {more ? "Less" : "Full sky report"}
              <span aria-hidden className={`transition-transform duration-300 ${more ? "rotate-180" : ""}`}>▾</span>
            </button>

            <div id="sky-more" className="hc-more" data-open={more}>
            <div className="flex min-h-0 flex-col">
            {/* One compact list: next phases, tonight's Moon window, sky quality */}
            <dl className="hc-sec hc-list mt-2 text-sm md:mt-4">
              {next && [
                { k: "Full moon", d: next.full, icon: "🌕" },
                { k: "New moon", d: next.new, icon: "🌑" },
              ].map((r) => (
                <div key={r.k} className="flex items-baseline justify-between gap-3 border-b border-bg-border/70 py-1.5">
                  <dt className="shrink-0 text-[11px] font-mono uppercase tracking-wider text-ink-muted"><span aria-hidden>{r.icon}</span> {r.k}</dt>
                  <dd className="text-right font-semibold text-ink tabular-nums">
                    {r.d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}
                    <span className="font-normal text-ink-muted"> · {daysUntil(r.d.toISOString())}</span>
                  </dd>
                </div>
              ))}
              {gazing && (
                <div className="flex items-baseline justify-between gap-3 border-b border-bg-border/70 py-1.5">
                  <dt className="shrink-0 text-[11px] font-mono uppercase tracking-wider text-ink-muted"><span aria-hidden>🔭</span> Moon <span className="max-sm:hidden">gazing</span></dt>
                  <dd className="text-right tabular-nums">
                    {gazing.window ? (
                      <>
                        <span className="font-semibold text-ink">{istTime(gazing.window.start)} – {istTime(gazing.window.end)}</span>
                        <span className="text-ink-muted"> · up to {Math.round(gazing.window.peakAlt)}°</span>
                      </>
                    ) : (
                      <span className="text-ink-muted">{gazing.reason || "Not in the dark sky tonight"}</span>
                    )}
                  </dd>
                </div>
              )}
              <div className="py-1.5">
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-[11px] font-mono uppercase tracking-wider text-ink-muted"><span aria-hidden>✨</span> Stargazing</dt>
                  <dd className="min-w-0 flex-1 max-w-[62%]"><MiniQuality score={quality.score} /></dd>
                </div>
                <p className="hc-reason mt-1 text-[13px] leading-snug text-ink-muted">{quality.reason}</p>
              </div>
            </dl>

            <div className="hc-sec mt-3">
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted mb-2">
                Planets tonight · highest in the dark
              </div>
              {visiblePlanets.length > 0 ? (
                <ul className="flex flex-wrap gap-x-5 gap-y-1">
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
              className="hc-sec mt-4 inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border transition-colors hover:bg-neon-cyan/10"
              style={{ color: "rgb(var(--neon-cyan))", borderColor: "rgb(var(--neon-cyan) / 0.5)" }}
            >
              <span aria-hidden>📅</span> Open sky calendar
            </button>
            {weather && (
              <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="mt-2 self-center text-[10px] font-mono text-ink-muted underline-offset-2 hover:underline sm:hidden">
                {weather.cloud}% cloud now · weather by Open-Meteo
              </a>
            )}
            </div>
            </div>
          </div>
          </div>
        </div>
      </div>

      <HeroLand className={SCENE} />
    </motion.div>
  );
}

/* ─── Observation-quality bar ────────────────────────────── */
function MiniQuality({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-display text-lg font-bold text-ink tabular-nums leading-none">{score}</span>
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
