/**
 * Upcoming celestial events.
 *
 * Nothing here is scraped or invented:
 *  - Moon phases and equinoxes/solstices are COMPUTED (Meeus, "Astronomical Algorithms",
 *    ch. 49 and ch. 27) and checked against known dates in scripts/test-events.ts.
 *  - Meteor showers use the long-established annual peak dates and typical ZHR from the
 *    International Meteor Organization; Moon interference at the peak is computed.
 *  - Eclipses are hand-entered lists taken from NASA tables (solar and lunar, to the end of 2030).
 *    Solar eclipse visibility from a given city is never claimed; for lunar eclipses the Moon's
 *    altitude over Ahmedabad at greatest eclipse is computed.
 */
import { moonPhases, seasonMoment, moonIllumination, SEASON_NAMES } from "./astro-math";
import { moonHorizontal } from "./moon-gazing";

export type EventKind = "moon" | "meteor" | "season" | "eclipse";

export interface CelestialEvent {
  id: string;
  kind: EventKind;
  title: string;
  /** Exact moment (UTC) for computed events, or the peak night for meteor showers */
  date: string;
  /** Precision of `date`: exact to the minute, or "night" (peak is overnight and may shift by a day) */
  precision: "minute" | "night" | "day";
  summary: string;
  visibility: string;
  tip: string;
  source: string;
  sourceUrl?: string;
}

// ─── Meteor showers (IMO annual calendar) ──────────────────────────────────

interface ShowerDef {
  name: string;
  month: number; // 1-12
  day: number; // night the peak begins
  zhr: number; // typical
  parent: string;
  note: string;
}

export const METEOR_SHOWERS: ShowerDef[] = [
  { name: "Quadrantids", month: 1, day: 3, zhr: 80, parent: "asteroid 2003 EH1", note: "Sharp peak lasting only a few hours; best in the northern hemisphere before dawn." },
  { name: "Lyrids", month: 4, day: 22, zhr: 18, parent: "comet C/1861 G1 Thatcher", note: "One of the oldest recorded showers; best after midnight." },
  { name: "Eta Aquariids", month: 5, day: 5, zhr: 50, parent: "comet 1P/Halley", note: "Debris from Halley's Comet; best before dawn, especially from tropical and southern latitudes." },
  { name: "Perseids", month: 8, day: 12, zhr: 100, parent: "comet 109P/Swift-Tuttle", note: "Rich in bright meteors; best after midnight in the northern hemisphere." },
  { name: "Orionids", month: 10, day: 21, zhr: 20, parent: "comet 1P/Halley", note: "Fast meteors from Halley's debris; best after midnight." },
  { name: "Leonids", month: 11, day: 17, zhr: 15, parent: "comet 55P/Tempel-Tuttle", note: "Fast meteors; best in the hours before dawn." },
  { name: "Geminids", month: 12, day: 13, zhr: 150, parent: "asteroid 3200 Phaethon", note: "Often the strongest shower of the year; active from the evening and best near 2 am." },
  { name: "Ursids", month: 12, day: 22, zhr: 10, parent: "comet 8P/Tuttle", note: "A modest shower best seen from northern latitudes before dawn." },
];

// ─── Eclipses (hand-verified: NASA, Wikipedia) ─────────────────────────────

interface EclipseDef {
  date: string; // ISO date (UTC)
  title: string;
  kind: "total" | "annular" | "partial" | "penumbral";
  /** Lunar eclipses only: time of greatest eclipse from NASA's table (Terrestrial Time, about 70 s ahead of UTC) */
  greatest?: string;
  regions: string;
  source: string;
  sourceUrl: string;
}

const NASA_ECLIPSES = "https://science.nasa.gov/eclipses/future-eclipses/";
const NASA_SOLAR_TABLE = "https://eclipse.gsfc.nasa.gov/SEdecade/SEdecade2021.html";
const NASA_LUNAR_TABLE = "https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html";
export const ECLIPSES: EclipseDef[] = [
  {
    date: "2027-02-06",
    title: "Annular solar eclipse",
    kind: "annular",
    regions: "Visible in parts of South America and Africa, including Chile, Argentina, Uruguay, Brazil, Ivory Coast, Ghana, Togo, Benin and Nigeria.",
    source: "NASA",
    sourceUrl: NASA_ECLIPSES,
  },
  {
    date: "2027-08-02",
    title: "Total solar eclipse",
    kind: "total",
    regions: "Totality crosses southern Spain, North Africa (Morocco, Algeria, Tunisia, Libya, Egypt), Saudi Arabia and Yemen.",
    source: "NASA",
    sourceUrl: NASA_ECLIPSES,
  },
  {
    date: "2028-01-26",
    title: "Annular solar eclipse",
    kind: "annular",
    regions: "Annularity crosses Ecuador, Peru, Brazil, Suriname, Spain and Portugal. A partial eclipse is seen from eastern North America, Central and South America, western Europe and north-west Africa.",
    source: "NASA / Wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Solar_eclipse_of_January_26,_2028",
  },
  {
    date: "2028-07-22",
    title: "Total solar eclipse (the Great Australasian Eclipse)",
    kind: "total",
    regions: "Totality crosses Australia and New Zealand.",
    source: "NASA / Wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Solar_eclipse_of_July_22,_2028",
  },
  { date: "2029-01-14", title: "Partial solar eclipse", kind: "partial", regions: "A partial eclipse seen from North America and Central America.", source: "NASA eclipse tables", sourceUrl: NASA_SOLAR_TABLE },
  { date: "2029-06-12", title: "Partial solar eclipse", kind: "partial", regions: "A partial eclipse seen from the Arctic, Scandinavia, Alaska, northern Asia and northern Canada.", source: "NASA eclipse tables", sourceUrl: NASA_SOLAR_TABLE },
  { date: "2029-07-11", title: "Partial solar eclipse", kind: "partial", regions: "A partial eclipse seen from southern Chile and southern Argentina.", source: "NASA eclipse tables", sourceUrl: NASA_SOLAR_TABLE },
  { date: "2029-12-05", title: "Partial solar eclipse", kind: "partial", regions: "A partial eclipse seen from southern Argentina, southern Chile and Antarctica.", source: "NASA eclipse tables", sourceUrl: NASA_SOLAR_TABLE },
  { date: "2030-06-01", title: "Annular solar eclipse", kind: "annular", regions: "Annularity crosses Algeria, Tunisia, Greece, Turkey, Russia, northern China and Japan. A partial eclipse is seen from Europe, northern Africa, the Middle East, Asia, the Arctic and Alaska.", source: "NASA eclipse tables", sourceUrl: NASA_SOLAR_TABLE },
  { date: "2030-11-25", title: "Total solar eclipse", kind: "total", regions: "Totality crosses Botswana, South Africa and Australia. A partial eclipse is seen from southern Africa, the southern Indian Ocean, the East Indies, Australia and Antarctica.", source: "NASA eclipse tables", sourceUrl: NASA_SOLAR_TABLE },
];

/**
 * Lunar eclipses, 2027 to 2030, from NASA's "Lunar Eclipses: 2021 - 2030" table.
 * Whether Ahmedabad can see each one is computed from the Moon's altitude at greatest eclipse.
 */
export const LUNAR_ECLIPSES: EclipseDef[] = [
  { date: "2027-02-20", greatest: "23:14:06", title: "Penumbral lunar eclipse", kind: "penumbral", regions: "the Americas, Europe, Africa and Asia", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2027-07-18", greatest: "16:04:09", title: "Penumbral lunar eclipse", kind: "penumbral", regions: "eastern Africa, Asia, Australia and the Pacific", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2027-08-17", greatest: "07:14:59", title: "Penumbral lunar eclipse", kind: "penumbral", regions: "the Pacific and the Americas", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2028-01-12", greatest: "04:14:13", title: "Partial lunar eclipse", kind: "partial", regions: "the Americas, Europe and Africa", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2028-07-06", greatest: "18:20:57", title: "Partial lunar eclipse", kind: "partial", regions: "Europe, Africa, Asia and Australia", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2028-12-31", greatest: "16:53:15", title: "Total lunar eclipse", kind: "total", regions: "Europe, Africa, Asia, Australia and the Pacific", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2029-06-26", greatest: "03:23:22", title: "Total lunar eclipse", kind: "total", regions: "the Americas, Europe, Africa and the Middle East", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2029-12-20", greatest: "22:43:12", title: "Total lunar eclipse", kind: "total", regions: "the Americas, Europe, Africa and Asia", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2030-06-15", greatest: "18:34:34", title: "Partial lunar eclipse", kind: "partial", regions: "Europe, Africa, Asia and Australia", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
  { date: "2030-12-09", greatest: "22:28:51", title: "Penumbral lunar eclipse", kind: "penumbral", regions: "the Americas, Europe, Africa and Asia", source: "NASA eclipse tables", sourceUrl: NASA_LUNAR_TABLE },
];
/** The eclipse lists end here; after this date the calendar shows none until more are added. */
export const ECLIPSES_KNOWN_UNTIL = "2030-12-31";

const FULL_MOON_NAMES = [
  "Wolf Moon", "Snow Moon", "Worm Moon", "Pink Moon", "Flower Moon", "Strawberry Moon",
  "Buck Moon", "Sturgeon Moon", "Harvest Moon", "Hunter's Moon", "Beaver Moon", "Cold Moon",
];

// ─── Event builders ────────────────────────────────────────────────────────

const fmtUtc = (d: Date) =>
  d.toLocaleString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + " UTC";

function isBlueMoon(full: Date): boolean {
  const monthFulls = moonPhases(
    new Date(Date.UTC(full.getUTCFullYear(), full.getUTCMonth(), 1)),
    new Date(Date.UTC(full.getUTCFullYear(), full.getUTCMonth() + 1, 1))
  ).filter((p) => p.type === "full");
  return monthFulls.length > 1 && monthFulls[1].date.getTime() === full.getTime();
}

function moonEvent(type: "new" | "full", date: Date): CelestialEvent {
  if (type === "full") {
    const name = isBlueMoon(date) ? "Blue Moon" : FULL_MOON_NAMES[date.getUTCMonth()];
    return {
      id: "full-" + date.toISOString().slice(0, 10),
      kind: "moon",
      title: `Full Moon (${name})`,
      date: date.toISOString(),
      precision: "minute",
      summary: `The Moon is fully illuminated at ${fmtUtc(date)}. "${name}" is a traditional name, not an astronomical one.`,
      visibility: "Visible worldwide, rising near sunset.",
      tip: "A full Moon washes out faint stars and nebulae, but it is a good night to look at the Moon itself through binoculars.",
      source: "Computed (Meeus)",
    };
  }
  return {
    id: "new-" + date.toISOString().slice(0, 10),
    kind: "moon",
    title: "New Moon",
    date: date.toISOString(),
    precision: "minute",
    summary: `The Moon is between Earth and the Sun at ${fmtUtc(date)}, so it is not visible.`,
    visibility: "Dark skies worldwide for the days around it.",
    tip: "The best nights of the month for faint galaxies, nebulae and the Milky Way. Find a site away from city lights.",
    source: "Computed (Meeus)",
  };
}

function seasonEvent(i: 0 | 1 | 2 | 3, d: Date): CelestialEvent {
  return {
    id: "season-" + d.toISOString().slice(0, 10),
    kind: "season",
    title: SEASON_NAMES[i],
    date: d.toISOString(),
    precision: "minute",
    summary:
      i % 2 === 0
        ? `Day and night are nearly equal in length everywhere on Earth. Moment: ${fmtUtc(d)}.`
        : `${i === 1 ? "Longest" : "Shortest"} day of the year in the northern hemisphere (the reverse in the south). Moment: ${fmtUtc(d)}.`,
    visibility: "Everywhere.",
    tip: i % 2 === 0 ? "The Sun rises due east and sets due west today." : "Note where the Sun rises and sets on the horizon; the points shift through the year.",
    source: "Computed (Meeus)",
  };
}

function showerEvent(s: ShowerDef, yr: number): CelestialEvent {
  const peak = new Date(Date.UTC(yr, s.month - 1, s.day, 20, 0, 0));
  // Illumination around the middle of the peak night (about 02:00 UTC the next day)
  const pct = Math.round(moonIllumination(new Date(Date.UTC(yr, s.month - 1, s.day + 1, 2, 0, 0))));
  const moonNote =
    pct <= 25 ? `The Moon is only about ${pct}% lit at the peak, so skies are dark.`
    : pct >= 70 ? `The Moon is about ${pct}% lit at the peak and will wash out fainter meteors.`
    : `The Moon is about ${pct}% lit at the peak.`;
  return {
    id: `shower-${s.name}-${yr}`,
    kind: "meteor",
    title: `${s.name} meteor shower peak`,
    date: peak.toISOString(),
    precision: "night",
    summary: `Typical rate about ${s.zhr} meteors per hour under ideal dark skies. Parent: ${s.parent}. ${moonNote}`,
    visibility: s.note,
    tip: "Use a dark site, lie back and give your eyes 20 minutes to adapt. No telescope is needed. The peak night can shift by a day.",
    source: "IMO annual calendar; Moon from computation",
  };
}

/** Instant of greatest eclipse (UTC) for a lunar eclipse; NASA's time is Terrestrial Time. */
const TT_MINUS_UTC = 70_000;
function eclipseMoment(e: EclipseDef): Date {
  return e.greatest ? new Date(Date.parse(`${e.date}T${e.greatest}Z`) - TT_MINUS_UTC) : new Date(e.date + "T00:00:00Z");
}

function lunarEclipseEvent(e: EclipseDef): CelestialEvent {
  const at = eclipseMoment(e);
  const alt = Math.round(moonHorizontal(at.getTime()).alt);
  const ist = at.toLocaleString("en-IN", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const what =
    e.kind === "total" ? "The whole Moon passes through Earth's dark inner shadow and turns coppery red."
    : e.kind === "partial" ? "Part of the Moon passes through Earth's dark inner shadow, as if a bite were taken out of it."
    : "The Moon passes through Earth's faint outer shadow only; the dimming is slight and easy to miss.";
  return {
    id: "lunar-eclipse-" + e.date,
    kind: "eclipse",
    title: e.title,
    date: at.toISOString(),
    precision: "minute",
    summary: `${what} Greatest eclipse is about ${ist} IST. NASA lists it as visible from ${e.regions}.`,
    visibility:
      alt >= 5 ? `From Ahmedabad the Moon is about ${alt}° above the horizon at greatest eclipse, so it can be seen if the sky is clear.`
      : alt >= -5 ? "From Ahmedabad the Moon is right at the horizon at greatest eclipse; at best a part of it is seen low down."
      : "From Ahmedabad the Moon is below the horizon at greatest eclipse, so little or none of it is visible.",
    tip: e.kind === "penumbral"
      ? "Safe to watch with the naked eye. Look for a soft grey shading on one side of the Moon near greatest eclipse."
      : "Safe to watch with the naked eye; binoculars show the colour well. The whole event lasts a few hours around the time given.",
    source: e.source,
    sourceUrl: e.sourceUrl,
  };
}

const ALL_ECLIPSES: { at: Date; make: () => CelestialEvent }[] = [];
function allEclipses() {
  if (!ALL_ECLIPSES.length) {
    for (const e of ECLIPSES) ALL_ECLIPSES.push({ at: eclipseMoment(e), make: () => eclipseEvent(e) });
    for (const e of LUNAR_ECLIPSES) ALL_ECLIPSES.push({ at: eclipseMoment(e), make: () => lunarEclipseEvent(e) });
  }
  return ALL_ECLIPSES;
}

function eclipseEvent(e: EclipseDef): CelestialEvent {
  return {
    id: "eclipse-" + e.date,
    kind: "eclipse",
    title: e.title,
    date: new Date(e.date + "T00:00:00Z").toISOString(),
    precision: "day",
    summary: e.regions,
    visibility: "Only along and near the path described. Check local circumstances before planning travel.",
    tip: "Never look at the Sun without certified solar-eclipse glasses or a proper solar filter, except during the brief totality of a total eclipse.",
    source: e.source,
    sourceUrl: e.sourceUrl,
  };
}

// ─── Public API ────────────────────────────────────────────────────────────

/** Every known event between two instants (inclusive), sorted by date. Used by the calendar. */
export function eventsInRange(from: Date, to: Date): CelestialEvent[] {
  const out: CelestialEvent[] = [];
  for (const p of moonPhases(from, to)) out.push(moonEvent(p.type, p.date));
  for (let yr = from.getUTCFullYear(); yr <= to.getUTCFullYear(); yr++) {
    for (const i of [0, 1, 2, 3] as const) {
      const d = seasonMoment(yr, i);
      if (d >= from && d <= to) out.push(seasonEvent(i, d));
    }
    for (const s of METEOR_SHOWERS) {
      const peak = new Date(Date.UTC(yr, s.month - 1, s.day, 20, 0, 0));
      if (peak >= from && peak <= to) out.push(showerEvent(s, yr));
    }
  }
  for (const e of allEclipses()) {
    if (e.at >= from && e.at <= to) out.push(e.make());
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Upcoming events from `now`: next full & new moon, next season change, upcoming meteor
 * showers (with computed Moon interference), and eclipses. Sorted by date.
 */
export function upcomingEvents(now = new Date(), limit = 8): CelestialEvent[] {
  const events: CelestialEvent[] = [];
  const horizon = new Date(now.getTime() + 150 * 86_400_000);

  const phases = moonPhases(now, horizon);
  const nextFull = phases.find((p) => p.type === "full");
  const nextNew = phases.find((p) => p.type === "new");
  if (nextFull) events.push(moonEvent("full", nextFull.date));
  if (nextNew) events.push(moonEvent("new", nextNew.date));

  // Next equinox / solstice
  const seasonLimit = new Date(now.getTime() + 200 * 86_400_000);
  seasons: for (const yr of [now.getUTCFullYear(), now.getUTCFullYear() + 1]) {
    for (const i of [0, 1, 2, 3] as const) {
      const d = seasonMoment(yr, i);
      if (d > now && d <= seasonLimit) {
        events.push(seasonEvent(i, d));
        break seasons;
      }
    }
  }

  // Meteor showers: next two peaks within the horizon
  const showers: CelestialEvent[] = [];
  for (const yr of [now.getUTCFullYear(), now.getUTCFullYear() + 1]) {
    for (const s of METEOR_SHOWERS) {
      const peak = new Date(Date.UTC(yr, s.month - 1, s.day, 20, 0, 0));
      const end = new Date(peak.getTime() + 36 * 3_600_000);
      if (end <= now || peak > horizon) continue;
      showers.push(showerEvent(s, yr));
    }
  }
  showers.sort((a, b) => a.date.localeCompare(b.date));
  events.push(...showers.slice(0, 2));

  // Eclipses
  for (const e of allEclipses()) {
    const d = e.at;
    if (d.getTime() + 86_400_000 > now.getTime() && d.getTime() < now.getTime() + 450 * 86_400_000) {
      events.push(e.make());
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit);
}
