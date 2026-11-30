import { moonPhases, seasonMoment, moonIllumination, moonAgeDays } from "../lib/astro-math";
import { upcomingEvents } from "../lib/events";

let fail = 0;
function check(name: string, ok: boolean, detail = "") {
  if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${detail}`);
}
const iso = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + "Z";
const within = (d: Date, ref: string, mins: number) => Math.abs(d.getTime() - Date.parse(ref)) <= mins * 60_000;

// New/full moons must fall on the dates of eclipses (eclipses only happen at new/full moon)
const nm = (y: number) => moonPhases(new Date(Date.UTC(y, 0, 1)), new Date(Date.UTC(y + 1, 0, 1)));
const has = (list: ReturnType<typeof nm>, type: string, day: string) => list.find((p) => p.type === type && p.date.toISOString().slice(0, 10) === day);
const p26 = nm(2026), p27 = nm(2027), p28 = nm(2028);
check("new moon 2026-02-17 (annular solar eclipse)", !!has(p26, "new", "2026-02-17"));
check("full moon 2026-03-03 (total lunar eclipse)", !!has(p26, "full", "2026-03-03"));
check("new moon 2026-08-12 (total solar eclipse)", !!has(p26, "new", "2026-08-12"));
check("full moon 2026-08-28 (partial lunar eclipse)", !!has(p26, "full", "2026-08-28"));
check("new moon 2027-02-06 (annular solar eclipse, NASA)", !!has(p27, "new", "2027-02-06"));
check("new moon 2027-08-02 (total solar eclipse, NASA)", !!has(p27, "new", "2027-08-02"));
check("new moon 2028-01-26 (annular solar eclipse)", !!has(p28, "new", "2028-01-26"));
check("new moon 2028-07-22 (total solar eclipse)", !!has(p28, "new", "2028-07-22"));
check("about 12-13 new moons per year", nm(2026).filter((p) => p.type === "new").length >= 12);
for (const p of p26.filter((p) => p.date.getUTCMonth() >= 10)) console.log("   2026", p.type, iso(p.date));

// Known moments (UTC), tolerance 15 min
const m26 = [seasonMoment(2026, 0), seasonMoment(2026, 1), seasonMoment(2026, 2), seasonMoment(2026, 3)];
console.log("   2026 equinox/solstice:", m26.map(iso).join(" | "));
check("March equinox 2026 ~ 20 Mar 14:46Z", within(m26[0], "2026-03-20T14:46:00Z", 15), iso(m26[0]));
check("June solstice 2026 ~ 21 Jun 08:24Z", within(m26[1], "2026-06-21T08:24:00Z", 15), iso(m26[1]));
check("September equinox 2026 ~ 23 Sep 00:05Z", within(m26[2], "2026-09-23T00:05:00Z", 15), iso(m26[2]));
check("December solstice 2026 ~ 21 Dec 20:50Z", within(m26[3], "2026-12-21T20:50:00Z", 15), iso(m26[3]));

// Illumination sanity: ~100% at full, ~0% at new, ~50% at quarter
const fullMar = has(p26, "full", "2026-03-03")!.date, newFeb = has(p26, "new", "2026-02-17")!.date;
check("illumination at full moon > 99%", moonIllumination(fullMar) > 99, moonIllumination(fullMar).toFixed(1));
check("illumination at new moon < 1%", moonIllumination(newFeb) < 1, moonIllumination(newFeb).toFixed(2));
const q = new Date((fullMar.getTime() + has(p26, "new", "2026-03-19")!.date.getTime()) / 2);
check("illumination midway full -> new ~ 50%", Math.abs(moonIllumination(q) - 50) < 8, moonIllumination(q).toFixed(1));
const d30 = new Date("2026-11-30T12:00:00Z");
console.log(`   2026-11-30 12:00Z: illumination ${moonIllumination(d30).toFixed(0)}%, age ${moonAgeDays(d30).toFixed(1)} d`);

// Upcoming events from a fixed date
const ev = upcomingEvents(new Date("2026-11-30T06:00:00Z"));
console.log("\nUpcoming from 2026-11-30:");
for (const e of ev) console.log(`   ${e.date.slice(0, 16)}  [${e.kind}] ${e.title}`);
check("events are in date order", ev.every((e, i) => i === 0 || ev[i - 1].date <= e.date));
check("includes Geminids", ev.some((e) => /Geminids/.test(e.title)));
check("includes December solstice", ev.some((e) => /December solstice/.test(e.title)));
check("no event dated in the past", ev.every((e) => Date.parse(e.date) + 36 * 3_600_000 > Date.parse("2026-11-30T06:00:00Z")));
check("every event has source + tip + visibility", ev.every((e) => e.source && e.tip && e.visibility));

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
