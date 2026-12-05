/**
 * Where the Sun, Moon and bright planets are in Ahmedabad's sky at a given moment, and when each
 * next rises or sets. Built on the position code already in lib/moon-gazing.ts and lib/planets.ts
 * (planets checked against JPL Horizons to under 0.1 degree), so nothing is fetched.
 */
import { AHMEDABAD, moonHorizontal, sunHorizontal } from "./moon-gazing";
import { planetHorizontal } from "./planets";

export type SkyBody = "Sun" | "Moon" | "Venus" | "Mars" | "Jupiter" | "Saturn";
export const SKY_BODIES: SkyBody[] = ["Sun", "Moon", "Venus", "Mars", "Jupiter", "Saturn"];

export interface SkyPosition {
  name: SkyBody;
  /** Degrees above the horizon (negative: below) */
  altitude: number;
  /** Degrees from north through east */
  azimuth: number;
  /** Above the horizon right now */
  up: boolean;
  /** Next time it crosses the horizon: a set if it is up, a rise if it is down. Null if none within 24 h. */
  nextEvent: { kind: "rise" | "set"; at: number } | null;
  /** Short status line, e.g. "Sets 1:12 am" */
  status: string;
}

const IST = 19_800_000;
const MIN = 60_000;

export function istClock(t: number): string {
  const d = new Date(t + IST);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export function horizontalOf(name: SkyBody, t: number): { alt: number; az: number } {
  if (name === "Sun") return sunHorizontal(t);
  if (name === "Moon") return moonHorizontal(t);
  return planetHorizontal(name, t, AHMEDABAD);
}

/** Altitude of the centre when the body appears on the horizon (refraction, plus the disc for Sun and Moon). */
function horizonAltitude(name: SkyBody): number {
  return name === "Sun" ? -0.833 : name === "Moon" ? 0.125 : -0.567;
}

/** The next rise or set after t, searched in 5 minute steps over 24 hours and refined to seconds. */
export function nextHorizonEvent(name: SkyBody, t: number): { kind: "rise" | "set"; at: number } | null {
  const h0 = horizonAltitude(name);
  const above = (x: number) => horizontalOf(name, x).alt >= h0;
  const start = above(t);
  const STEP = 5 * MIN;
  for (let x = t + STEP; x <= t + 24 * 60 * MIN; x += STEP) {
    if (above(x) !== start) {
      let a = x - STEP, b = x;
      for (let i = 0; i < 16; i++) {
        const m = (a + b) / 2;
        if (above(m) === start) a = m; else b = m;
      }
      return { kind: start ? "set" : "rise", at: b };
    }
  }
  return null;
}

export function skyPosition(name: SkyBody, t: number): SkyPosition {
  const h = horizontalOf(name, t);
  const up = h.alt >= horizonAltitude(name);
  const nextEvent = nextHorizonEvent(name, t);
  const status = nextEvent
    ? `${nextEvent.kind === "set" ? "Sets" : "Rises"} ${istClock(nextEvent.at)}`
    : up ? "Up all day" : "Below the horizon";
  return { name, altitude: h.alt, azimuth: h.az, up, nextEvent, status };
}

/** All six bodies at time t. */
export function skyPositions(t: number = Date.now()): SkyPosition[] {
  return SKY_BODIES.map((n) => skyPosition(n, t));
}

/** Lowest altitude that is still drawn on the hero sky (just under the horizon). */
export const MIN_DRAWN_ALTITUDE = -2;

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export function compassPoint(az: number): string {
  return COMPASS[Math.round((((az % 360) + 360) % 360) / 45) % 8];
}
