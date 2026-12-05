import { skyPositions, skyPosition, nextHorizonEvent, compassPoint, istClock, SKY_BODIES } from "../lib/sky-positions";
import { gazingForDate } from "../lib/moon-gazing";

let fail = 0;
const check = (name: string, ok: boolean) => { console.log((ok ? "PASS  " : "FAIL  ") + name); if (!ok) fail++; };
const mins = (a: number, b: number) => Math.abs(a - b) / 60_000;

// 16:30 IST on 5 Dec 2026: afternoon in Ahmedabad
const t = Date.parse("2026-12-05T11:00:00Z");
const all = skyPositions(t);
check("six bodies, in a fixed order", all.map((p) => p.name).join() === SKY_BODIES.join());
check("altitudes and azimuths are in range", all.every((p) => p.altitude >= -90 && p.altitude <= 90 && p.azimuth >= 0 && p.azimuth < 360));

const sun = all.find((p) => p.name === "Sun")!;
check(`Sun is up in the south-west in the afternoon (${sun.altitude.toFixed(0)} deg, ${compassPoint(sun.azimuth)})`, sun.up && compassPoint(sun.azimuth) === "SW");
// Ahmedabad sunset on 5 December is about 17:53 IST
const sunset = Date.parse("2026-12-05T12:23:00Z");
check(`Sun's next event is sunset near 17:53 IST (${sun.nextEvent ? istClock(sun.nextEvent.at) : "none"})`, sun.nextEvent?.kind === "set" && mins(sun.nextEvent.at, sunset) < 6);
check(`status reads "${sun.status}"`, /^Sets \d{1,2}:\d{2} pm$/.test(sun.status));

// After sunset the Sun is down and its next event is tomorrow's sunrise (about 07:08 IST)
const night = skyPosition("Sun", Date.parse("2026-12-05T16:00:00Z"));
check(`after dark the Sun is down and rises about 07:08 IST (${night.status})`, !night.up && night.nextEvent?.kind === "rise" && mins(night.nextEvent.at, Date.parse("2026-12-06T01:38:00Z")) < 8);

// Moonrise agrees with the moon-gazing code already used by the sky calendar
const g = gazingForDate(2026, 11, 6, 8); // night of 6 Dec IST
const before = (g.rise as Date).getTime() - 3 * 3_600_000;
const ev = nextHorizonEvent("Moon", before);
check(`next moonrise matches gazingForDate (${ev ? istClock(ev.at) : "none"})`, ev?.kind === "rise" && mins(ev.at, (g.rise as Date).getTime()) < 6);

// A planet that is up reports a set, one that is down reports a rise
for (const p of all.filter((x) => x.name !== "Sun" && x.name !== "Moon")) {
  check(`${p.name}: ${p.up ? "up" : "down"}, ${p.status}`, p.nextEvent !== null && p.nextEvent.kind === (p.up ? "set" : "rise") && p.nextEvent.at > t);
}
check("compass points", compassPoint(0) === "N" && compassPoint(91) === "E" && compassPoint(200) === "S" && compassPoint(359) === "N");

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
