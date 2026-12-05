import { altitude, horizontal, sunHorizontal, moonHorizontal, moonPosition, AHMEDABAD } from "../lib/moon-gazing";
import { planetHorizontal, planetAltitude } from "../lib/planets";
import { STARS, FIGURES, starHorizontal } from "../lib/stars";

let fail = 0;
const check = (name: string, ok: boolean) => { console.log((ok ? "PASS  " : "FAIL  ") + name); if (!ok) fail++; };
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
const star = (n: string) => STARS.find((s) => s.name === n)!;
const t0 = Date.parse("2026-12-05T18:00:00Z"); // 23:30 IST

// Polaris sits due north at the observer's latitude
const pol = starHorizontal(star("Polaris"), t0);
check(`Polaris altitude ~ latitude (${pol.alt.toFixed(1)})`, near(pol.alt, AHMEDABAD.lat, 1));
check(`Polaris azimuth ~ north (${pol.az.toFixed(1)})`, pol.az < 3 || pol.az > 357);

// Sirius crosses the meridian due south at 90 - lat + dec
let best = { alt: -90, az: 0 };
for (let t = t0; t < t0 + 86_400_000; t += 60_000) { const h = starHorizontal(star("Sirius"), t); if (h.alt > best.alt) best = h; }
check(`Sirius culminates at ${best.alt.toFixed(1)} deg (expect ~50.3)`, near(best.alt, 90 - AHMEDABAD.lat - 16.74, 0.3));
check(`Sirius culminates due south (${best.az.toFixed(1)})`, near(best.az, 180, 1));

// Rising objects are in the east, setting ones in the west
const rigelEarly = starHorizontal(star("Rigel"), Date.parse("2026-12-05T14:30:00Z")); // 20:00 IST
check(`Rigel is in the eastern half at 20:00 IST (${rigelEarly.az.toFixed(0)})`, rigelEarly.az > 0 && rigelEarly.az < 180);
const sunSet = sunHorizontal(Date.parse("2026-12-05T12:20:00Z")); // 17:50 IST, about sunset
check(`Sun near the horizon at 17:50 IST (${sunSet.alt.toFixed(1)})`, near(sunSet.alt, 0, 2.5));
check(`December sunset is in the south-west (${sunSet.az.toFixed(0)})`, sunSet.az > 235 && sunSet.az < 250);
const sunNoon = sunHorizontal(Date.parse("2026-12-05T07:00:00Z")); // 12:30 IST
check(`Sun is high and south near midday (${sunNoon.alt.toFixed(0)} deg, az ${sunNoon.az.toFixed(0)})`, sunNoon.alt > 40 && near(sunNoon.az, 180, 12));

// The new helpers agree with the altitude functions already in use
check("horizontal() altitude equals altitude()", near(horizontal(100, 20, 2461380.2).alt, altitude(100, 20, 2461380.2), 1e-9));
check("planetHorizontal altitude equals planetAltitude", near(planetHorizontal("Jupiter", t0).alt, planetAltitude("Jupiter", t0), 1e-9));
check("moonHorizontal altitude equals moonPosition", near(moonHorizontal(t0).alt, moonPosition(t0).alt, 1e-9));

// Catalogue sanity
check("every figure refers to stars in the catalogue", FIGURES.every((f) => [f.label, ...f.chains.flat()].every((n) => STARS.some((s) => s.name === n))));
check("star names are unique", new Set(STARS.map((s) => s.name)).size === STARS.length);
check("coordinates are in range", STARS.every((s) => s.ra >= 0 && s.ra < 24 && Math.abs(s.dec) <= 90));
// Orion's belt is three stars within 3 degrees of each other
const belt = ["Mintaka", "Alnilam", "Alnitak"].map((n) => starHorizontal(star(n), t0));
check("Orion's belt stars sit together", Math.hypot(belt[0].alt - belt[2].alt, (belt[0].az - belt[2].az) * Math.cos(belt[1].alt * Math.PI / 180)) < 3.2);

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
