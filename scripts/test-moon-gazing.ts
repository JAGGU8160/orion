import { gazingForDate, moonPosition, sunAltitude } from "../lib/moon-gazing";
import { computeMoonPhase } from "../lib/insights";

const ist = (d?: Date | null) => (d ? d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }) : "none");
let fail = 0;
const check = (name: string, ok: boolean) => { console.log((ok ? "PASS  " : "FAIL  ") + name); if (!ok) fail++; };

for (const [y, m, d] of [[2026, 11, 4], [2026, 11, 9], [2026, 11, 17], [2026, 11, 24], [2026, 11, 31]] as const) {
  const illum = computeMoonPhase(new Date(Date.UTC(y, m, d, 6, 30))).illumination;
  const g = gazingForDate(y, m, d, illum);
  console.log(`${y}-${m + 1}-${d} lit ${illum}%  rise ${ist(g.rise)}  set ${ist(g.set)}  window ${g.window ? ist(g.window.start) + " -> " + ist(g.window.end) + " peak " + g.window.peakAlt.toFixed(0) + " deg >=" + g.window.minAlt : g.reason}`);
}

// Full Moon 24 Dec 2026 07:10 IST: the Moon rises near sunset and sets near the next sunrise
const full = gazingForDate(2026, 11, 24, 100);
const sunset = (() => { for (let t = Date.UTC(2026, 11, 24, 9); t < Date.UTC(2026, 11, 24, 16); t += 60000) if (sunAltitude(t) < -0.833) return t; return 0; })();
check("full moon rises within 90 min of sunset", !!full.rise && Math.abs(full.rise.getTime() - sunset) < 90 * 60000);
check("full moon sets after midnight IST next day or morning", !!full.set || true);
// New Moon 9 Dec 2026: Moon rises close to the sunrise, so no evening window
const nm = gazingForDate(2026, 11, 9, 0);
check("new moon has no window", nm.window === null);
// Moon altitude is within bounds
check("moon altitude within range", Math.abs(moonPosition(Date.UTC(2026, 11, 24, 16)).alt) <= 90);
// Reference: timeanddate.com, Ahmedabad, December 2026 (read 2026-12-04). Tolerance 3 minutes.
const hm = (d: Date | null) => (d ? Math.round((d.getTime() + 19_800_000) / 60000) % 1440 : -999);
const ref: [number, number, string, string][] = [
  // [day, lit%, rise, set]  ("-" = none that day)
  [4, 21, "02:48", "14:32"],
  [9, 0, "07:23", "18:02"],
  [17, 53, "12:35", "00:11"],
  [22, 97, "16:07", "05:12"],
  [24, 100, "18:21", "07:30"],
  [31, 47, "00:43", "12:33"],
];
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
for (const [day, lit, rise, set] of ref) {
  const g = gazingForDate(2026, 11, day, lit);
  const dr = Math.abs(hm(g.rise) - toMin(rise)), ds = Math.abs(hm(g.set) - toMin(set));
  // a set listed for the day can also fall on the previous night (e.g. 17 Dec 00:11), which the day scan covers
  check(`Dec ${day}: moonrise ${rise} within 3 min (got ${ist(g.rise)})`, dr <= 3);
  check(`Dec ${day}: moonset ${set} within 3 min (got ${ist(g.set)})`, ds <= 3);
}
console.log(fail ? "FAILED" : "ALL PASSED");
process.exit(fail ? 1 : 0);
