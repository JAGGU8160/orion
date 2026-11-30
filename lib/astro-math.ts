/**
 * Astronomy math shared by the Sky Tonight widget and the Upcoming Events list.
 * Algorithms from Jean Meeus, "Astronomical Algorithms" (ch. 25, 27, 47, 49).
 * Accuracy: new/full moon and equinox/solstice times to within a few minutes; Moon
 * illumination to about 1%.
 */

// ─── Julian date helpers ───────────────────────────────────────────────────

export const J2000 = 2451545.0;
const rad = (d: number) => (d * Math.PI) / 180;
const sin = (d: number) => Math.sin(rad(d));

export function jdToDate(jd: number): Date {
  return new Date((jd - 2440587.5) * 86_400_000);
}
/** Approximate ΔT (TT − UT) in seconds for the 2020s–2030s. */
const DELTA_T = 69;
function jdeToUtc(jde: number): Date {
  return new Date(jdToDate(jde).getTime() - DELTA_T * 1000);
}

// ─── Moon phases (Meeus ch. 49) ────────────────────────────────────────────

function phaseJde(k: number, full: boolean): number {
  const T = k / 1236.85;
  let jde =
    2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T - 0.00000011 * T ** 3;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T ** 3 - 0.000000058 * T ** 4;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T ** 3 + 0.000000011 * T ** 4;
  const O = 124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T ** 3;

  const c = full
    ? [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209]
    : [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208];
  jde +=
    c[0] * sin(Mp) +
    c[1] * E * sin(M) +
    c[2] * sin(2 * Mp) +
    c[3] * sin(2 * F) +
    c[4] * E * sin(Mp - M) +
    c[5] * E * sin(Mp + M) +
    c[6] * E * E * sin(2 * M) -
    0.00111 * sin(Mp - 2 * F) -
    0.00057 * sin(Mp + 2 * F) +
    0.00056 * E * sin(2 * Mp + M) -
    0.00042 * sin(3 * Mp) +
    0.00042 * E * sin(M + 2 * F) +
    0.00038 * E * sin(M - 2 * F) -
    0.00024 * E * sin(2 * Mp - M) -
    0.00017 * sin(O);
  return jde;
}

export interface MoonPhaseEvent {
  type: "new" | "full";
  date: Date;
}

/** New and full moons between two dates (UTC), in order. */
export function moonPhases(from: Date, to: Date): MoonPhaseEvent[] {
  const year = from.getUTCFullYear() + (from.getUTCMonth() + from.getUTCDate() / 31) / 12;
  const k0 = Math.floor((year - 2000) * 12.3685) - 2;
  const out: MoonPhaseEvent[] = [];
  for (let k = k0; k < k0 + 60; k++) {
    for (const full of [false, true]) {
      const d = jdeToUtc(phaseJde(full ? k + 0.5 : k, full));
      if (d >= from && d <= to) out.push({ type: full ? "full" : "new", date: d });
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

// ─── Equinoxes and solstices (Meeus ch. 27) ────────────────────────────────

const SEASON_A = [485, 203, 199, 182, 156, 136, 77, 74, 70, 58, 52, 50, 45, 44, 29, 18, 17, 16, 14, 12, 12, 12, 9, 8];
const SEASON_B = [
  324.96, 337.23, 342.08, 27.85, 73.14, 171.52, 222.54, 296.72, 243.58, 119.81, 297.17, 21.02, 247.54, 325.15,
  60.93, 155.12, 288.79, 198.04, 199.76, 95.39, 287.11, 320.81, 227.73, 15.45,
];
const SEASON_C = [
  1934.136, 32964.467, 20.186, 445267.112, 45036.886, 22518.443, 65928.934, 3034.906, 9037.513, 33718.147,
  150.678, 2281.226, 29929.562, 31555.956, 4443.417, 67555.328, 4562.452, 62894.029, 31436.921, 14577.848,
  31931.756, 34777.259, 1222.114, 16859.074,
];

export type SeasonName = "March equinox" | "June solstice" | "September equinox" | "December solstice";

export function seasonMoment(year: number, which: 0 | 1 | 2 | 3): Date {
  const Y = (year - 2000) / 1000;
  const jde0 = [
    2451623.80984 + 365242.37404 * Y + 0.05169 * Y ** 2 - 0.00411 * Y ** 3 - 0.00057 * Y ** 4,
    2451716.56767 + 365241.62603 * Y + 0.00325 * Y ** 2 + 0.00888 * Y ** 3 - 0.0003 * Y ** 4,
    2451810.21715 + 365242.01767 * Y - 0.11575 * Y ** 2 + 0.00337 * Y ** 3 + 0.00078 * Y ** 4,
    2451900.05952 + 365242.74049 * Y - 0.06223 * Y ** 2 - 0.00823 * Y ** 3 + 0.00032 * Y ** 4,
  ][which];
  const T = (jde0 - J2000) / 36525;
  const W = 35999.373 * T - 2.47;
  const dl = 1 + 0.0334 * Math.cos(rad(W)) + 0.0007 * Math.cos(rad(2 * W));
  let S = 0;
  for (let i = 0; i < 24; i++) S += SEASON_A[i] * Math.cos(rad(SEASON_B[i] + SEASON_C[i] * T));
  return jdeToUtc(jde0 + (0.00001 * S) / dl);
}

export const SEASON_NAMES: SeasonName[] = ["March equinox", "June solstice", "September equinox", "December solstice"];


// ─── Moon elongation and illumination (low-precision Meeus ch. 47 / 25) ─────

function norm360(x: number): number {
  return ((x % 360) + 360) % 360;
}

/** Julian day (UT) for a JS Date. */
export function julianDayUtc(d: Date): number {
  return d.getTime() / 86_400_000 + 2440587.5;
}

/** Moon-minus-Sun ecliptic longitude in degrees, 0-360 (0 = new, 180 = full). */
export function moonElongation(d: Date): number {
  const T = (julianDayUtc(d) - J2000) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const moonLon =
    Lp +
    6.288774 * sin(Mp) +
    1.274027 * sin(2 * D - Mp) +
    0.658314 * sin(2 * D) +
    0.213618 * sin(2 * Mp) -
    0.185116 * sin(M) -
    0.114332 * sin(2 * F);
  const L0 = 280.46646 + 36000.76983 * T;
  const sunLon = L0 + 1.914602 * sin(M) + 0.019993 * sin(2 * M);
  return norm360(moonLon - sunLon);
}

/** Percentage of the Moon's disc that is lit (0-100). */
export function moonIllumination(d: Date): number {
  return ((1 - Math.cos(rad(moonElongation(d)))) / 2) * 100;
}

/** Days since the most recent true new moon. */
export function moonAgeDays(d: Date): number {
  const prev = moonPhases(new Date(d.getTime() - 32 * 86_400_000), d).filter((p) => p.type === "new");
  const last = prev[prev.length - 1];
  return last ? (d.getTime() - last.date.getTime()) / 86_400_000 : 0;
}
