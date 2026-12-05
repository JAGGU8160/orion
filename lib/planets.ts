/**
 * Which naked-eye planets can be seen tonight from Ahmedabad.
 *
 * Positions come from JPL's approximate Keplerian elements (Standish, valid 1800-2050), which are
 * good to a few arcminutes: far better than the whole degrees shown. Nothing is looked up at run
 * time. Light-time and refraction are ignored (both well under a degree here).
 */
import { AHMEDABAD, altitude, eclToEq, horizontal, sunAltitude } from "./moon-gazing";

const rad = Math.PI / 180;
const IST = 19_800_000;
const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

// a (au), e, I, L, longitude of perihelion, longitude of node (deg): value at J2000, change per century
type Elements = [number, number, number, number, number, number, number, number, number, number, number, number];
const ELEMENTS: Record<string, Elements> = {
  Mercury: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  Venus: [0.72333566, 0.0000039, 0.00677672, -0.00004107, 3.39467605, -0.0007889, 181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  Earth: [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  Mars: [1.52371034, 0.00001847, 0.0933941, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  Jupiter: [5.202887, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  Saturn: [9.53667594, -0.0012506, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
};

export const NAKED_EYE_PLANETS = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;

/** Heliocentric position in the J2000 ecliptic frame, in au. */
function heliocentric(name: string, T: number): [number, number, number] {
  const el = ELEMENTS[name];
  const a = el[0] + el[1] * T;
  const e = el[2] + el[3] * T;
  const I = (el[4] + el[5] * T) * rad;
  const L = el[6] + el[7] * T;
  const peri = el[8] + el[9] * T;
  const node = (el[10] + el[11] * T) * rad;
  const w = peri * rad - node;
  const M = ((((L - peri) % 360) + 540) % 360 - 180) * rad;
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cn = Math.cos(node), sn = Math.sin(node), ci = Math.cos(I), si = Math.sin(I);
  return [
    (cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp,
    (cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp,
    sw * si * xp + cw * si * yp,
  ];
}

/** Geocentric right ascension and declination (equinox of date), in degrees. */
export function planetRaDec(name: string, t: number): { ra: number; dec: number } {
  const T = (t / DAY + 2440587.5 - 2451545) / 36525;
  const p = heliocentric(name, T);
  const e = heliocentric("Earth", T);
  const x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2];
  // J2000 ecliptic longitude, moved to the equinox of date by the general precession
  const lon = Math.atan2(y, x) / rad + 1.396971 * T;
  const lat = Math.atan2(z, Math.hypot(x, y)) / rad;
  return eclToEq(lon, lat, T);
}

export function planetAltitude(name: string, t: number, site = AHMEDABAD): number {
  const { ra, dec } = planetRaDec(name, t);
  return altitude(ra, dec, t / DAY + 2440587.5, site);
}

export function planetHorizontal(name: string, t: number, site = AHMEDABAD): { alt: number; az: number } {
  const { ra, dec } = planetRaDec(name, t);
  return horizontal(ra, dec, t / DAY + 2440587.5, site);
}

export interface VisiblePlanet {
  name: string;
  /** Highest altitude reached while the sky is dark tonight, in whole degrees */
  altitude: number;
  /** When it is that high, IST, e.g. "9:40 pm" */
  bestTime: string;
}

function istClock(t: number): string {
  const d = new Date(t + IST);
  const h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** Lowest altitude that counts as comfortably visible. */
export const MIN_PLANET_ALT = 10;

/**
 * Planets that climb to at least 10 degrees while the Sun is more than 6 degrees below the horizon,
 * for the night in progress or, during the day, the coming night. Highest first.
 */
export function planetsTonight(now: number = Date.now()): VisiblePlanet[] {
  const ist = new Date(now + IST);
  let midnight = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST;
  // Before dawn we are still in the night that began yesterday evening
  if (ist.getUTCHours() < 12 && sunAltitude(now) <= -6) midnight -= DAY;
  const n0 = midnight + 12 * HOUR, n1 = n0 + DAY;

  const best = new Map<string, { alt: number; at: number }>();
  for (let t = n0; t <= n1; t += 5 * MIN) {
    if (sunAltitude(t) > -6) continue;
    for (const name of NAKED_EYE_PLANETS) {
      const alt = planetAltitude(name, t);
      const cur = best.get(name);
      if (!cur || alt > cur.alt) best.set(name, { alt, at: t });
    }
  }
  return [...best.entries()]
    .filter(([, b]) => b.alt >= MIN_PLANET_ALT)
    .map(([name, b]) => ({ name, altitude: Math.round(b.alt), bestTime: istClock(b.at) }))
    .sort((a, b) => b.altitude - a.altitude);
}
