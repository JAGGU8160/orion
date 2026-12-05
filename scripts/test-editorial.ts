import { evaluate, curate, MIN_PUBLISH_SCORE } from "../lib/editorial";
import type { Article } from "../lib/types";

const NOW = Date.parse("2026-11-30T06:00:00Z");
const hoursAgo = (h: number) => new Date(NOW - h * 3_600_000).toISOString();

function art(title: string, o: Partial<Article> = {}): Article {
  return {
    timestamp: hoursAgo(3), type: "news", source: "NASA", title,
    aiSummary: "", tweet: "", localNote: "", category: "General",
    localRelevance: "", url: "https://science.nasa.gov/x/" + encodeURIComponent(title),
    imageUrl: "https://assets.science.nasa.gov/a.jpg", publishedAt: hoursAgo(3), ...o,
  } as Article;
}

let fail = 0;
function expect(name: string, got: boolean, want: boolean, why = "") {
  const ok = got === want;
  if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${want ? "accept" : "reject"}  ${name}  ${why}`);
}

// ── Must be EXCLUDED (never enter the feed)
const excluded: [string, Partial<Article>?][] = [
  ["SpaceX Falcon 9 launches 24 Starlink satellites from Florida"],
  ["Launch Preview: Russian, Chinese, and SpaceX rockets to launch this week"],
  ["Rocket Lab to launch new Neutron rocket in December"],
  ["Starship Flight 12 static fire completed ahead of launch window"],
  ["Ariane 6 completes tenth flight with next expected on 17 December"],
  ["Orbital startup raises $120 million Series B to build space tugs"],
  ["Firefly Aerospace announces partnership with Northrop Grumman"],
  ["Blue Origin wins contract for lunar lander upgrades"],
  ["Space company valuation hits $10 billion in new funding round"],
  ["NASA budget cuts threaten science missions, lawmakers warn"],
  ["Astronauts complete spacewalk outside the space station"],
  ["Progress MS-36 set to launch to ISS from Baikonur"],
  ["Northrop books sixth Falcon 9 for Cygnus as Antares 330 waits"],
  ["Thales Alenia Space to establish dedicated company for cargo return services"],
  ["Satellite internet constellation expands with 50 new satellites"],
  ["New factory opens to manufacture small satellites"],
  ["Space Minds podcast: the commercial space economy"],
  ["You won't believe what NASA just found on Mars!!"],
  ["ALIENS CONFIRMED BY SHOCKING NEW TELESCOPE IMAGE"],
  ["APOD: 2026 November 30 – Supermoon Before Star Cluster"],
  ["Local bakery wins award for best croissant"],
  ["Astrophysics Seminar: New views of distant galaxies with the Webb telescope"],
  ["NASA Exoplanet Science Colloquium on habitable worlds this week"],
  ["Call for proposals: Hubble telescope observing cycle opens"],
  ["Lunar and planetary science workshop to discuss Mars sample results"],
  ["ISS crew (9)", { category: "ISS", type: "iss_crew", aiSummary: "9 humans are in space aboard the ISS" }],
  ["Asteroid (2018 VL8) passes Earth", { category: "Asteroid", aiSummary: "Asteroid (2018 VL8), ~12 meters, passes 14.2 lunar distances from Earth." }],
  ["Webb telescope news with bad date", { publishedAt: "not-a-date", timestamp: "garbage" }],
  ["Webb reveals distant galaxy", { publishedAt: new Date(NOW + 10 * 86_400_000).toISOString(), timestamp: new Date(NOW + 10 * 86_400_000).toISOString() }],
];
for (const [t, o] of excluded) { const v = evaluate(art(t, o), NOW); expect(t.slice(0, 70), v.ok, false, `(${v.reason})`); }

// ── Must be ACCEPTED
const accepted: [string, Partial<Article>?][] = [
  ["Webb telescope reveals most distant galaxy yet observed", { aiSummary: "Spectroscopy confirms a galaxy whose light left when the universe was young." }],
  ["Supermoon rises before the Pleiades star cluster tonight", { aiSummary: "The Moon passes close to the Pleiades, visible with binoculars." }],
  ["Perseid meteor shower will peak this weekend under dark skies", { aiSummary: "Up to 100 meteors per hour visible to the naked eye." }],
  ["Astronomers discover potentially habitable exoplanet orbiting nearby red dwarf", { aiSummary: "The rocky world lies in the habitable zone." }],
  ["Hubble image shows spiral galaxy NGC 4394 in stunning detail", { aiSummary: "A new Hubble observation of a barred spiral galaxy." }],
  ["Total lunar eclipse will be visible across Asia next month", { aiSummary: "The Moon will pass through Earth's shadow." }],
  ["Gravitational waves from neutron star merger detected by LIGO", { aiSummary: "A kilonova followed the merger." }],
  ["Juno spacecraft reveals new storms on Jupiter", { aiSummary: "Jupiter's atmosphere shows unexpected features." }],
  ["Strong solar storm sparks auroras at low latitudes", { aiSummary: "A coronal mass ejection triggered a geomagnetic storm." }],
  ["Asteroid 2026 XY will pass closer than the Moon", { category: "Asteroid", aiSummary: "Asteroid 2026 XY, ~30 meters, passes 0.8 lunar distances from Earth." }],
];
for (const [t, o] of accepted) { const v = evaluate(art(t, o), NOW); expect(t.slice(0, 70), v.ok, true, `(${v.reason}${v.score ? ` score=${v.score}` : ""} ${v.topic ?? ""})`); }

// ── Duplicate prevention: same story from different publishers keeps exactly one
const dupes = [
  art("Webb telescope reveals most distant galaxy yet observed", { source: "NASA", aiSummary: "Distant galaxy confirmed by spectroscopy.", url: "https://science.nasa.gov/webb-1" }),
  art("Webb telescope reveals the most distant galaxy ever observed", { source: "Space.com", aiSummary: "Distant galaxy confirmed.", url: "https://space.com/webb-galaxy" }),
  art("James Webb finds most distant galaxy observed to date", { source: "Phys.org", aiSummary: "Distant galaxy.", url: "https://phys.org/news/webb" }),
  art("Juno spacecraft reveals new storms on Jupiter", { aiSummary: "Jupiter's atmosphere shows unexpected features.", url: "https://science.nasa.gov/juno" }),
];
const cur = curate(dupes, NOW);
expect(`dedupe: 4 inputs (3 same story + 1 other) -> ${cur.length} kept`, cur.length === 2, true);

// ── Combined feed: a mix with 6 junk items must produce ONLY the 2 good ones
const mix = [
  ...excluded.slice(0, 6).map(([t, o]) => art(t, o)),
  art("Supermoon rises before the Pleiades star cluster tonight", { aiSummary: "Visible with binoculars." }),
  art("Perseid meteor shower will peak this weekend", { aiSummary: "Visible to the naked eye." }),
];
const feed = curate(mix, NOW);
expect(`mixed feed leaks no excluded story (${feed.length} published)`, feed.length === 2 && feed.every((a) => !/launch|raises|partnership|contract|budget|Starship/i.test(a.title)), true);
expect(`published stories all score >= ${MIN_PUBLISH_SCORE}`, feed.every((a) => (a.editorialScore || 0) >= MIN_PUBLISH_SCORE), true);

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
