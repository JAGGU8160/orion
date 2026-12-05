/**
 * Moonrise, moonset and the best moon-gazing window for Ahmedabad.
 *
 * Everything is computed from the Moon's and Sun's positions; nothing is looked up or invented.
 * Moon: Astronomical Almanac low-precision series (about 0.3 degrees), converted to a topocentric
 * altitude with parallax. Sun: low-precision solar coordinates (about 0.01 degrees).
 * Expect rise and set times within a few minutes of an almanac, which is what the display claims.
 */

export const AHMEDABAD = { name: "Ahmedabad, Gujarat", lat: 23.0225, lon: 72.5714 };

const rad = Math.PI / 180;
const IST = 19_800_000;
const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;
const norm360 = (x: number) => ((x % 360) + 360) % 360;
const jd = (t: number) => t / DAY + 2440587.5;

function gmst(JD: number): number {
  const T = (JD - 2451545) / 36525;
  return norm360(280.46061837 + 360.98564736629 * (JD - 2451545) + 0.000387933 * T * T);
}

export function altitude(raDeg: number, decDeg: number, JD: number, site = AHMEDABAD): number {
  const H = (gmst(JD) + site.lon - raDeg) * rad;
  const sinh = Math.sin(site.lat * rad) * Math.sin(decDeg * rad) + Math.cos(site.lat * rad) * Math.cos(decDeg * rad) * Math.cos(H);
  return Math.asin(Math.max(-1, Math.min(1, sinh))) / rad;
}

/** Altitude and azimuth (from north, through east) in degrees. */
export function horizontal(raDeg: number, decDeg: number, JD: number, site = AHMEDABAD): { alt: number; az: number } {
  const H = (gmst(JD) + site.lon - raDeg) * rad;
  const lat = site.lat * rad, dec = decDeg * rad;
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) / rad + 180;
  return { alt: altitude(raDeg, decDeg, JD, site), az: norm360(az) };
}

export function eclToEq(lonDeg: number, latDeg: number, T: number): { ra: number; dec: number } {
  const eps = (23.439291 - 0.0130042 * T) * rad;
  const l = lonDeg * rad, b = latDeg * rad;
  const x = Math.cos(b) * Math.cos(l);
  const y = Math.cos(b) * Math.sin(l) * Math.cos(eps) - Math.sin(b) * Math.sin(eps);
  const z = Math.cos(b) * Math.sin(l) * Math.sin(eps) + Math.sin(b) * Math.cos(eps);
  return { ra: norm360(Math.atan2(y, x) / rad), dec: Math.asin(z) / rad };
}

const s = (d: number) => Math.sin(d * rad);
const c = (d: number) => Math.cos(d * rad);

/** Topocentric altitude of the Moon's centre in degrees, and the altitude at which its upper limb rises or sets. */
function moonEq(t: number): { ra: number; dec: number; par: number; JD: number } {
  const JD = jd(t);
  const T = (JD - 2451545) / 36525;
  const lon =
    218.32 + 481267.881 * T +
    6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T) +
    0.66 * s(235.7 + 890534.22 * T) + 0.21 * s(269.9 + 954397.74 * T) -
    0.19 * s(357.5 + 35999.05 * T) - 0.11 * s(186.5 + 966404.03 * T);
  const lat =
    5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) -
    0.28 * s(318.3 + 6003.15 * T) - 0.17 * s(217.6 - 407332.21 * T);
  const par =
    0.9508 + 0.0518 * c(135.0 + 477198.87 * T) + 0.0095 * c(259.3 - 413335.36 * T) +
    0.0078 * c(235.7 + 890534.22 * T) + 0.0028 * c(269.9 + 954397.74 * T);
  return { ...eclToEq(lon, lat, T), par, JD };
}

/** Topocentric altitude and azimuth of the Moon's centre, in degrees. */
export function moonHorizontal(t: number): { alt: number; az: number } {
  const m = moonEq(t);
  const h = horizontal(m.ra, m.dec, m.JD);
  return { alt: h.alt - m.par * Math.cos(h.alt * rad), az: h.az };
}

export function moonPosition(t: number): { alt: number; horizon: number } {
  const { ra, dec, par, JD } = moonEq(t);
  const geo = altitude(ra, dec, JD);
  const topo = geo - par * Math.cos(geo * rad);
  // upper limb on the horizon: 34' refraction plus the semi-diameter (0.2725 x parallax)
  return { alt: topo, horizon: -(0.5667 + 0.2725 * par) };
}

function sunEq(t: number): { ra: number; dec: number; JD: number } {
  const JD = jd(t);
  const n = JD - 2451545;
  const L = norm360(280.46 + 0.9856474 * n);
  const g = norm360(357.528 + 0.9856003 * n);
  const lam = L + 1.915 * s(g) + 0.02 * s(2 * g);
  const T = n / 36525;
  return { ...eclToEq(lam, 0, T), JD };
}

export function sunAltitude(t: number): number {
  const { ra, dec, JD } = sunEq(t);
  return altitude(ra, dec, JD);
}

export function sunHorizontal(t: number): { alt: number; az: number } {
  const { ra, dec, JD } = sunEq(t);
  return horizontal(ra, dec, JD);
}

function bisect(pred: (t: number) => boolean, falseT: number, trueT: number): number {
  let a = falseT, b = trueT;
  for (let i = 0; i < 18; i++) {
    const m = (a + b) / 2;
    if (pred(m)) b = m; else a = m;
  }
  return b;
}

export interface GazingWindow {
  start: Date;
  end: Date;
  peakAlt: number;
  peakAt: Date;
  /** Altitude the Moon stays above for the whole window */
  minAlt: number;
}

export interface GazingInfo {
  rise: Date | null;
  set: Date | null;
  window: GazingWindow | null;
  /** Why there is no window, when there is none */
  reason: string | null;
  /** The Moon is a very thin crescent, whatever the window */
  thin: boolean;
}

/** Moonrise, moonset and the best window for the night that begins on this IST calendar date. */
export function gazingForDate(y: number, m0: number, d: number, illumination: number): GazingInfo {
  const start = Date.UTC(y, m0, d) - IST; // IST midnight
  const STEP = 5 * MIN;

  // Moonrise and moonset within this IST day
  let rise: Date | null = null, set: Date | null = null;
  const above = (t: number) => { const p = moonPosition(t); return p.alt >= p.horizon; };
  let prev = above(start);
  for (let t = start + STEP; t <= start + DAY; t += STEP) {
    const now = above(t);
    if (now !== prev) {
      if (now && !rise) rise = new Date(bisect(above, t - STEP, t));
      if (!now && !set) set = new Date(bisect((x) => !above(x), t - STEP, t));
      prev = now;
    } else prev = now;
  }

  // Best window: dark sky (Sun below -6 degrees, civil twilight over) and a comfortable altitude.
  // Take the highest altitude band that gives at least 45 minutes.
  const n0 = start + 12 * HOUR, n1 = n0 + DAY;
  const dark = (t: number) => sunAltitude(t) <= -6;
  let window: GazingWindow | null = null;
  for (const minAlt of [30, 20, 10, 3]) {
    const good = (t: number) => dark(t) && moonPosition(t).alt >= minAlt;
    let best: { a: number; b: number } | null = null;
    let runStart: number | null = null;
    let lastGood = n0;
    const close = (first: number, last: number) => {
      const a = first === n0 ? first : bisect(good, first - STEP, first);
      const b = last + STEP > n1 ? last : bisect((x) => !good(x), last, last + STEP);
      if (!best || b - a > best.b - best.a) best = { a, b };
    };
    for (let t = n0; t <= n1; t += STEP) {
      if (good(t)) {
        if (runStart === null) runStart = t;
        lastGood = t;
      } else if (runStart !== null) {
        close(runStart, lastGood);
        runStart = null;
      }
    }
    if (runStart !== null) close(runStart, lastGood);
    const found = best as { a: number; b: number } | null;
    if (found && found.b - found.a >= 45 * MIN) {
      const best2 = found;
      let peakAlt = -90, peakAt = best2.a;
      for (let t = best2.a; t <= best2.b; t += 2 * MIN) {
        const alt = moonPosition(t).alt;
        if (alt > peakAlt) { peakAlt = alt; peakAt = t; }
      }
      window = { start: new Date(best2.a), end: new Date(best2.b), peakAlt, peakAt: new Date(peakAt), minAlt };
      break;
    }
  }

  let reason: string | null = null;
  if (!window) {
    if (illumination < 2) reason = "New Moon: it is too close to the Sun to see.";
    else {
      let darkUp = false;
      for (let t = n0; t <= n1; t += STEP) if (dark(t) && above(t)) { darkUp = true; break; }
      reason = darkUp
        ? "The Moon is only briefly above the horizon in the dark."
        : "The Moon is below the horizon, or up only in daylight.";
    }
  }

  return { rise, set, window, reason, thin: illumination < 6 };
}
