/**
 * Upcoming celestial events.
 *
 * Nothing here is scraped or invented:
 *  - Moon phases and equinoxes/solstices are COMPUTED (Meeus, "Astronomical Algorithms",
 *    ch. 49 and ch. 27) and checked against known dates in scripts/test-events.ts.
 *  - Meteor showers use the long-established annual peak dates and typical ZHR from the
 *    International Meteor Organization; Moon interference at the peak is computed.
 *  - Eclipses are a short hand-verified list (NASA / Wikipedia). Only events whose dates and
 *    regions were verified are listed; visibility from a given city is never claimed.
 */
import { moonPhases, seasonMoment, moonIllumination, SEASON_NAMES } from "./astro-math";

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
  kind: "total" | "annular";
  regions: string;
  source: string;
  sourceUrl: string;
}

const NASA_ECLIPSES = "https://science.nasa.gov/eclipses/future-eclipses/";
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
    regions: "Check the NASA eclipse page for the path of annularity.",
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
];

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
  for (const e of ECLIPSES) {
    const d = new Date(e.date + "T00:00:00Z");
    if (d >= from && d <= to) out.push(eclipseEvent(e));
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
  for (const e of ECLIPSES) {
    const d = new Date(e.date + "T00:00:00Z");
    if (d.getTime() + 86_400_000 > now.getTime() && d.getTime() < now.getTime() + 450 * 86_400_000) {
      events.push(eclipseEvent(e));
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit);
}
