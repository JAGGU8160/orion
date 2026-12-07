"use client";

import { useEffect, useState } from "react";
import type { MoonPhase } from "@/lib/insights";
import { MIN_DRAWN_ALTITUDE, compassPoint, istClock, skyPositions, type SkyPosition } from "@/lib/sky-positions";
import { FIGURES, STARS, starHorizontal } from "@/lib/stars";
import MoonDisc from "./MoonDisc";

/**
 * The hero's stargazing scene.
 *
 *  - HeroSky and HeroLand: the layered picture (sky with nebula or clouds; hills and children
 *    with a telescope). LiveSky is drawn between them, so things set behind the hills.
 *    Night and day versions cross-fade with the site theme (`data-theme` on <html>), so the AUTO
 *    toggle, which follows Gujarat's sunrise and sunset, switches it by itself.
 *  - LiveSky: the Sun, Moon and planets where they really are over Ahmedabad right now, as a
 *    360 degree panorama (north at both edges, south in the middle, horizon at the bottom edge).
 *
 * Colours and animations live in app/globals.css under "HERO SCENE".
 */

// ─── Backdrop ──────────────────────────────────────────────────────────────

// Decorative background stars: fixed pseudo-random positions so server and client agree
const FIELD = Array.from({ length: 110 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin((i + 1) * n) * 43758.5453; return x - Math.floor(x); };
  return { x: Math.round(r(12.9898) * 1200), y: Math.round(r(78.233) * 380), r: Math.round((0.5 + r(37.719) * 1.1) * 100) / 100, tw: i % 5 === 0, d: (i % 9) * 0.5 };
});

export function HeroSky({ className = "absolute inset-0" }: { className?: string }) {
  return (
    <div className={`${className} overflow-hidden`} aria-hidden>
      {/* skies */}
      <div className="hero-night absolute inset-0" style={{ background: "linear-gradient(180deg,#0B0F2A 0%,#141B41 52%,#2B1B4A 100%)" }} />
      <div className="hero-day absolute inset-0" style={{ background: "linear-gradient(180deg,#5EA8F7 0%,#B9E2FE 55%,#EAF4FF 100%)" }} />

      {/* nebula glow (night) */}
      <div className="hero-night absolute inset-0">
        <div className="hero-nebula absolute -left-[10%] top-[4%] h-[62%] w-[60%] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(124,92,255,.30), rgba(124,92,255,0))" }} />
        <div className="hero-nebula absolute left-[32%] -top-[12%] h-[58%] w-[52%] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(56,189,248,.18), rgba(56,189,248,0))", animationDelay: "-7s" }} />
        <div className="hero-nebula absolute right-[2%] top-[18%] h-[52%] w-[40%] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(236,72,153,.16), rgba(236,72,153,0))", animationDelay: "-12s" }} />
      </div>

      {/* a shooting star now and then (night) */}
      <div className="hero-night absolute inset-0">
        <span className="hero-meteor" style={{ top: "12%", left: "58%", animationDelay: "3s" }} />
        <span className="hero-meteor" style={{ top: "26%", left: "92%", animationDelay: "11s", animationDuration: "17s" }} />
        <span className="hero-meteor" style={{ top: "6%", left: "30%", animationDelay: "19s", animationDuration: "23s" }} />
      </div>

      {/* drifting clouds (day) */}
      <div className="hero-day absolute inset-0">
        {[
          { top: "12%", w: 190, dur: 95, delay: -20, o: 0.9 },
          { top: "30%", w: 130, dur: 130, delay: -70, o: 0.75 },
          { top: "6%", w: 110, dur: 160, delay: -110, o: 0.65 },
          { top: "40%", w: 160, dur: 115, delay: -45, o: 0.6 },
        ].map((c, i) => (
          <svg key={i} viewBox="0 0 200 70" className="hero-cloud absolute" style={{ top: c.top, width: c.w, opacity: c.o, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}>
            <g fill="#ffffff">
              <ellipse cx="60" cy="44" rx="46" ry="20" />
              <ellipse cx="104" cy="32" rx="40" ry="26" />
              <ellipse cx="146" cy="46" rx="42" ry="18" />
              <rect x="40" y="44" width="124" height="20" rx="10" />
            </g>
          </svg>
        ))}
      </div>

      <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <g className="hero-night" fill="#dfe8ff">
          {FIELD.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.tw ? undefined : 0.55} className={s.tw ? "hero-twinkle" : undefined} style={s.tw ? { animationDelay: `${s.d}s` } : undefined} />
          ))}
        </g>
      </svg>
    </div>
  );
}

export function HeroLand({ className = "absolute inset-0" }: { className?: string }) {
  return (
    <div className={`pointer-events-none ${className} z-[6] overflow-hidden`} aria-hidden>
      {/* Below md the picture stops 165px short of the bottom and plain hillside carries the
          headline, so the text never covers the children. */}
      <div className="hero-land absolute inset-x-0 bottom-0 h-[166px] md:hidden" style={{ background: "var(--hero-ground)" }} />
      <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 bottom-[165px] h-[calc(100%-165px)] w-full translate-y-[38px] md:translate-y-0 md:bottom-0 md:h-full">
        <path className="hero-land" style={{ fill: "var(--hero-hill-far)" }} d="M0 400 C150 360 300 380 450 395 S750 350 900 385 S1100 370 1200 390 L1200 600 L0 600Z" />
        <path className="hero-land" style={{ fill: "var(--hero-hill-mid)" }} d="M0 432 C200 402 350 442 560 426 S900 402 1200 442 L1200 600 L0 600Z" />
        <g className="hero-land" style={{ fill: "var(--hero-hill-mid)" }}>
          <path d="M92 428 L104 388 L116 428Z" /><path d="M118 430 L128 398 L138 430Z" /><path d="M176 424 L190 380 L204 424Z" /><path d="M214 428 L224 400 L234 428Z" />
          <path d="M690 422 L702 386 L714 422Z" /><path d="M722 420 L730 396 L738 420Z" />
        </g>
        <path className="hero-land" style={{ fill: "var(--hero-ground)" }} d="M0 455 C180 415 360 405 520 428 C700 455 900 520 1200 505 L1200 600 L0 600Z" />

        {/* children with a telescope, as silhouettes with a rim of light at night */}
        <g className="hero-land hero-figures" style={{ fill: "var(--hero-figure)", stroke: "var(--hero-figure)" }} strokeLinecap="round" strokeWidth="0">
          {/* child at the eyepiece */}
          <circle cx="461" cy="375" r="8.5" />
          <path d="M450 405 Q449 388 456 384 L466 384 Q471 390 468 405Z" />
          <path d="M451 404 L453 426 L458 426 L459 409 L461 426 L466 426 L467 404Z" />
          <path d="M464 390 L476 392" strokeWidth="5" fill="none" />
          {/* telescope */}
          <g transform="translate(499 374) rotate(-32)">
            <rect x="-31" y="-6.5" width="64" height="13" rx="3.5" />
            <rect x="-38" y="-3.5" width="9" height="7" rx="2" />
            <rect x="29" y="-8" width="7" height="16" rx="2" />
          </g>
          <path d="M497 381 L484 428 M497 381 L497 430 M497 381 L511 431" strokeWidth="3" fill="none" />
          {/* child pointing at the sky */}
          <circle cx="545" cy="372" r="9.5" />
          <path d="M534 408 Q533 388 540 383 L551 383 Q557 389 556 408Z" />
          <path d="M535 407 L537 436 L543 436 L545 413 L547 436 L553 436 L555 407Z" />
          <path d="M552 388 L575 357" strokeWidth="5.5" fill="none" />
          <path d="M537 389 L533 406" strokeWidth="5" fill="none" />
          {/* small child with binoculars */}
          <circle cx="585" cy="397" r="8" />
          <path d="M577 425 Q576 409 581 406 L589 406 Q594 410 593 425Z" />
          <path d="M578 424 L579 443 L584 443 L585 429 L586 443 L591 443 L592 424Z" />
          <path d="M580 410 L581 399 M590 410 L589 399" strokeWidth="4" fill="none" />
          <rect x="578" y="392" width="14" height="6" rx="2" />
        </g>
      </svg>

      {/* keeps the headline readable where it sits on the hillside */}
      <div className="hero-land absolute inset-x-0 bottom-0 hidden h-[46%] md:block" style={{ background: "linear-gradient(0deg, var(--hero-ground) 18%, transparent 100%)" }} />
    </div>
  );
}

// ─── Live sky ──────────────────────────────────────────────────────────────

const PLANET_COLOR: Record<string, string> = { Venus: "#ffffff", Mars: "#ff9a76", Jupiter: "#f6dca6", Saturn: "#ecd58c" };
const PLANET_SIZE: Record<string, number> = { Venus: 11, Mars: 8, Jupiter: 10, Saturn: 9 };

const xPct = (az: number) => (az / 360) * 100;
const yPct = (alt: number) => (1 - alt / 90) * 100;

function Tooltip({ p, below, align }: { p: SkyPosition; below: boolean; align: "left" | "center" | "right" }) {
  const side = align === "left" ? "left-0" : align === "right" ? "right-0" : "left-1/2 -translate-x-1/2";
  return (
    <span
      role="tooltip"
      className={`pointer-events-none absolute ${below ? "top-full mt-2" : "bottom-full mb-2"} ${side} z-30 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100`}
      style={{ background: "rgba(8,12,32,.94)", border: "1px solid rgba(160,180,255,.28)" }}
    >
      <span className="block text-[12px] font-semibold text-white tabular-nums">{p.name} · {Math.round(p.altitude)}°</span>
      <span className="block text-[11px] tabular-nums" style={{ color: "rgba(200,212,245,.85)" }}>
        {p.altitude < 0 ? "On the horizon" : `In the ${compassPoint(p.azimuth)}`} · {p.status}
      </span>
    </span>
  );
}

export function LiveSky({ moon, className = "" }: { moon: MoonPhase; className?: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    const onVisible = () => { if (!document.hidden) setNow(Date.now()); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVisible); };
  }, []);

  if (now === null) return <div className={className} />;

  const bodies = skyPositions(now).filter((p) => p.altitude > MIN_DRAWN_ALTITUDE);
  const stars = STARS.map((s) => ({ s, h: starHorizontal(s, now) })).filter((x) => x.h.alt > 1);
  const pos = new Map(STARS.map((s) => [s.name, starHorizontal(s, now)]));
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (const f of FIGURES) {
    for (const chain of f.chains) {
      for (let i = 1; i < chain.length; i++) {
        const a = pos.get(chain[i - 1])!, b = pos.get(chain[i])!;
        if (a.alt <= 1 || b.alt <= 1 || Math.abs(a.az - b.az) > 90) continue;
        lines.push({ x1: a.az, y1: 90 - a.alt, x2: b.az, y2: 90 - b.alt });
      }
    }
  }
  // A thin Moon close to the Sun is lost in daylight: do not draw what nobody can see
  const sunUp = bodies.some((b) => b.name === "Sun" && b.altitude > 0);
  const moonLost = sunUp && moon.illumination < 12;
  // Planet labels sit to the right of the dot; flip or drop them when they would collide or clip
  const planets = bodies.filter((b) => b.name !== "Sun" && b.name !== "Moon");
  const labelSide = new Map<string, "right" | "left" | "below">();
  planets.forEach((p, i) => {
    const x = xPct(p.azimuth), y = yPct(Math.max(p.altitude, 0));
    const clash = planets.slice(0, i).some((q) => Math.abs(xPct(q.azimuth) - x) < 22 && Math.abs(yPct(Math.max(q.altitude, 0)) - y) < 14);
    labelSide.set(p.name, clash ? "below" : x > 76 ? "left" : "right");
  });
  const up = bodies.filter((b) => b.name !== "Sun").map((b) => `${b.name} ${Math.round(b.altitude)} degrees`);

  return (
    <div className={`pointer-events-none ${className}`}>
      <p className="sr-only">
        Sky over Ahmedabad at {istClock(now)} IST. {up.length ? `Above the horizon: ${up.join(", ")}.` : "No planets or Moon above the horizon."}
      </p>

      {/* real bright stars and constellation figures (night) */}
      <div className="hero-night absolute inset-0" aria-hidden>
        <svg viewBox="0 0 360 90" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <g stroke="rgba(170,190,255,.38)" strokeWidth="1" fill="none">
            {lines.map((l, i) => <line key={i} {...l} vectorEffect="non-scaling-stroke" />)}
          </g>
        </svg>
        {stars.map(({ s, h }, i) => {
          const size = Math.max(1.5, 4.6 - s.mag * 1.1);
          return (
            <span
              key={s.name}
              className={`absolute rounded-full ${i % 3 === 0 ? "hero-twinkle" : ""}`}
              style={{ left: `${xPct(h.az)}%`, top: `${yPct(h.alt)}%`, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, background: "#eef3ff", boxShadow: s.mag < 0.6 ? "0 0 6px rgba(200,215,255,.9)" : undefined, animationDelay: `${(i % 7) * 0.45}s` }}
            />
          );
        })}
      </div>

      {/* compass along the horizon */}
      <div className="absolute inset-x-0 bottom-1 hidden sm:block" aria-hidden>
        {[["E", 90], ["S", 180], ["W", 270]].map(([d, az]) => (
          <span key={d} className="hero-compass absolute -translate-x-1/2 font-mono text-[10px] tracking-widest" style={{ left: `${xPct(az as number)}%`, bottom: 0 }}>{d}</span>
        ))}
      </div>

      {bodies.filter((p) => !(p.name === "Moon" && moonLost)).map((p) => {
        const x = xPct(p.azimuth), y = yPct(Math.max(p.altitude, 0));
        const below = y < 26;
        const align = x < 16 ? "left" : x > 84 ? "right" : "center";
        const label = `${p.name}, ${Math.round(p.altitude)} degrees above the horizon, ${p.status}`;
        const theme = p.name === "Sun" ? "hero-day" : "";
        return (
          <button
            key={p.name}
            type="button"
            aria-label={label}
            className={`group pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${theme}`}
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            {p.name === "Sun" ? (
              <span className="hero-sun block h-9 w-9 rounded-full sm:h-11 sm:w-11" />
            ) : p.name === "Moon" ? (
              <span className="hero-moon block">
                <MoonDisc illumination={moon.illumination} waxing={moon.waxing} elongation={moon.elongation} px={96} className="h-8 w-8 sm:h-10 sm:w-10" />
              </span>
            ) : (
              <span className="hero-planet block rounded-full" style={{ width: PLANET_SIZE[p.name], height: PLANET_SIZE[p.name], background: PLANET_COLOR[p.name], color: PLANET_COLOR[p.name] }} />
            )}
            {p.name !== "Sun" && p.name !== "Moon" && (
              <span
                className={`hero-body-label absolute whitespace-nowrap text-[10.5px] font-semibold ${
                  labelSide.get(p.name) === "below" ? "left-1/2 top-full -mt-1.5 -translate-x-1/2"
                  : labelSide.get(p.name) === "left" ? "right-full top-1/2 -mr-1 -translate-y-1/2"
                  : "left-full top-1/2 -ml-1 -translate-y-1/2"
                }`}
              >
                {p.name}
              </span>
            )}
            <Tooltip p={p} below={below} align={align} />
          </button>
        );
      })}
    </div>
  );
}
