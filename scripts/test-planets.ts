import { planetRaDec, planetsTonight, planetAltitude, MIN_PLANET_ALT } from "../lib/planets";
import { sunAltitude } from "../lib/moon-gazing";

let fail = 0;
const check = (name: string, ok: boolean) => { console.log((ok ? "PASS  " : "FAIL  ") + name); if (!ok) fail++; };

// Geocentric apparent RA/Dec (degrees) from JPL Horizons, fetched 2026-12-05
const REF: [string, string, number, number][] = [
  ["Mercury", "2026-12-05T15:00:00Z", 236.90418, -18.93204],
  ["Mercury", "2027-06-15T15:00:00Z", 95.90929, 21.21397],
  ["Venus", "2026-12-05T15:00:00Z", 209.41941, -9.87943],
  ["Venus", "2027-06-15T15:00:00Z", 67.06293, 20.99651],
  ["Mars", "2026-12-05T15:00:00Z", 156.40415, 12.46534],
  ["Mars", "2027-06-15T15:00:00Z", 165.72327, 7.13212],
  ["Jupiter", "2026-12-05T15:00:00Z", 149.43771, 13.3055],
  ["Jupiter", "2027-06-15T15:00:00Z", 145.19531, 14.88429],
  ["Saturn", "2026-12-05T15:00:00Z", 8.321, 0.79663],
  ["Saturn", "2027-06-15T15:00:00Z", 24.40838, 7.62619],
];
for (const [name, iso, ra, dec] of REF) {
  const p = planetRaDec(name, Date.parse(iso));
  const dRa = (((p.ra - ra + 540) % 360) - 180) * Math.cos((dec * Math.PI) / 180);
  const err = Math.hypot(dRa, p.dec - dec);
  check(`${name} ${iso.slice(0, 10)} within 0.25 deg of Horizons (off by ${err.toFixed(3)})`, err < 0.25);
}

// Tonight's list: every entry is really above the threshold, in the dark, at the stated moment
for (const iso of ["2026-12-05T10:00:00Z", "2026-12-05T21:00:00Z", "2027-06-15T10:00:00Z"]) {
  const now = Date.parse(iso);
  const list = planetsTonight(now);
  console.log(`${iso}: ${list.map((p) => `${p.name} ${p.altitude} deg at ${p.bestTime}`).join(", ") || "none"}`);
  check(`${iso} sorted highest first, all >= ${MIN_PLANET_ALT} deg`, list.every((p, i) => p.altitude >= MIN_PLANET_ALT && (i === 0 || list[i - 1].altitude >= p.altitude)));
  check(`${iso} times look like IST clock times`, list.every((p) => /^\d{1,2}:\d{2} (am|pm)$/.test(p.bestTime)));
}
// 02:30 IST and the following midday IST straddle the same/next night: the pre-dawn call must describe the night in progress
const preDawn = Date.parse("2026-12-05T21:00:00Z");
check("pre-dawn call is in darkness", sunAltitude(preDawn) <= -6);
// Jupiter and Mars (RA about 10h) culminate before dawn in December 2026 and are high from 23 N
check("Jupiter is well up at 02:30 IST on 6 Dec 2026", planetAltitude("Jupiter", preDawn) > 30);
check("Jupiter listed for the night in progress", planetsTonight(preDawn).some((p) => p.name === "Jupiter"));

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
