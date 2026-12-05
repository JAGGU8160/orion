import { moonPhases } from "../lib/astro-math";
import { ECLIPSES, LUNAR_ECLIPSES, ECLIPSES_KNOWN_UNTIL, eventsInRange, upcomingEvents } from "../lib/events";

let fail = 0;
const check = (name: string, ok: boolean) => { console.log((ok ? "PASS  " : "FAIL  ") + name); if (!ok) fail++; };

// Independent check of the hand-entered lists: a solar eclipse can only happen at new moon and a
// lunar eclipse at full moon, and our moon phases are computed, not typed in.
const phases = moonPhases(new Date("2026-12-01T00:00:00Z"), new Date("2031-01-15T00:00:00Z"));
const nearest = (type: string, t: number) => Math.min(...phases.filter((p) => p.type === type).map((p) => Math.abs(p.date.getTime() - t))) / 3_600_000;

for (const e of ECLIPSES) {
  const h = nearest("new", Date.parse(e.date + "T12:00:00Z"));
  check(`solar ${e.date} (${e.kind}) falls on a computed new moon (${h.toFixed(1)} h from midday)`, h <= 12);
}
for (const e of LUNAR_ECLIPSES) {
  // Greatest eclipse is within about an hour of the instant of full moon
  const h = nearest("full", Date.parse(`${e.date}T${e.greatest}Z`));
  check(`lunar ${e.date} ${e.greatest} (${e.kind}) is within 1.5 h of a computed full moon (${h.toFixed(2)} h)`, h <= 1.5);
}

check("10 solar and 10 lunar eclipses, in date order", ECLIPSES.length === 10 && LUNAR_ECLIPSES.length === 10
  && [ECLIPSES, LUNAR_ECLIPSES].every((l) => l.every((e, i) => i === 0 || l[i - 1].date < e.date)));
check("nothing is listed after the stated end date", [...ECLIPSES, ...LUNAR_ECLIPSES].every((e) => e.date <= ECLIPSES_KNOWN_UNTIL));

const all = eventsInRange(new Date("2026-12-01T00:00:00Z"), new Date("2031-01-01T00:00:00Z")).filter((e) => e.kind === "eclipse");
check(`the calendar range returns all 20 (${all.length})`, all.length === 20 && new Set(all.map((e) => e.id)).size === 20);

// 31 Dec 2028, total: greatest eclipse 16:52 UTC = 22:22 IST, Moon high over Ahmedabad
const ny = all.find((e) => e.id === "lunar-eclipse-2028-12-31")!;
console.log("   " + ny.summary + "\n   " + ny.visibility);
check("31 Dec 2028 total lunar eclipse: 10:22 pm IST, Moon well up over Ahmedabad", /10:22\s?pm/i.test(ny.summary) && /about \d\d° above/.test(ny.visibility));
// 12 Jan 2028, partial: 04:13 UTC = 09:43 IST, daytime in India, Moon down
const jan = all.find((e) => e.id === "lunar-eclipse-2028-01-12")!;
check("12 Jan 2028 partial: Moon below the Ahmedabad horizon", /below the horizon/.test(jan.visibility));
// 20 Feb 2027 23:13 UTC is already 21 Feb in India
check("20 Feb 2027 penumbral falls on 21 Feb IST", /21 February/.test(all.find((e) => e.id === "lunar-eclipse-2027-02-20")!.summary));

const up = upcomingEvents(new Date("2027-02-01T00:00:00Z"), 12).filter((e) => e.kind === "eclipse").map((e) => e.id);
check(`upcoming list carries both kinds (${up.join(", ")})`, up.includes("eclipse-2027-02-06") && up.includes("lunar-eclipse-2027-02-20"));

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
