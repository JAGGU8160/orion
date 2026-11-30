import type { Article } from "./types";

/**
 * Orion editorial gate.
 *
 * Every article — from the Google Sheet or from live sources — must pass through
 * `curate()` before it can appear anywhere on the site. Articles that match an
 * exclusion rule are REMOVED from the eligible feed (they are not merely ranked lower).
 *
 * Scoring (0-100): relevance 25 · significance 20 · rarity 20 · visual/observational 15 ·
 * timeliness 10 · source reliability 10.
 */

export type Topic =
  | "Celestial Events"
  | "Discoveries"
  | "Telescopes & Images"
  | "Solar System"
  | "Observing";

export const TOPICS: Topic[] = [
  "Celestial Events",
  "Discoveries",
  "Telescopes & Images",
  "Solar System",
  "Observing",
];

export interface ScoreBreakdown {
  relevance: number;
  significance: number;
  rarity: number;
  visual: number;
  timeliness: number;
  reliability: number;
}

export interface Verdict {
  ok: boolean;
  reason: string;
  topic?: Topic;
  score?: number;
  breakdown?: ScoreBreakdown;
  timing?: "upcoming" | "past";
}

/** Minimum score to publish at all, and to be eligible for Top Stories. */
export const MIN_PUBLISH_SCORE = 45;
export const MIN_TOP_STORY_SCORE = 60;

// ─── Exclusion rules ───────────────────────────────────────────────────────

/** Matched against the TITLE only: launches, crew/station operations, programme hardware. */
const DENY_TITLE: RegExp[] = [
  // Rocket launches and launch operations
  /\b(launch(es|ed|ing)?|lift-?off|rockets?|falcon\s?(9|heavy)|starship|starlink|boosters?|ariane|vulcan|atlas v|new glenn|new shepard|electron rocket|soyuz|long march|chang zheng|h3 rocket|pslv|gslv|lvm3|static fire|scrubs?|rideshare|payloads?|launch pad|launch window|countdown|reentry|re-entry|splashdown|docking|undocking)\b/i,
  // Crewed-flight and station operations (not astronomy)
  /\b(astronauts?|cosmonauts?|taikonauts?|crew-?\d+|spacewalks?|space station|\bISS\b|tiangong|cygnus|dragon cargo|progress ms|crs-?\d+|starliner|spacesuits?)\b/i,
  // Programme hardware and politics
  /\b(artemis|\bSLS\b|orion spacecraft|lunar lander|moon base|nasa budget|budget|appropriations|congress|senate|lawmakers|administrator|workforce|layoffs?|shutdown|policy|regulat\w*|\bFAA\b|\bFCC\b|licen[sc]e|lawsuit|court)\b/i,
  // Business
  /\b(funding|raises? (\$|funding|capital|money)|raised \$|valuation|invest(or|ors|ment|ments)|\bIPO\b|acquisitions?|acquires?|acquired|merger (agreement|with|between)|merges? with|to merge with|partnerships?|partners? with|contracts?|awarded|awards? contract|\bCEO\b|appoints?|appointed|hires?|revenue|stock price|startups?|series [a-d]\b|billion-dollar|million-dollar|bankrupt\w*|spinoff|spin-off)\b/i,
  // Infrastructure and manufacturing
  /\b(satellite internet|broadband|megaconstellations?|constellation of satellites|manufactur\w*|factory|production line|supply chain|spaceport|headquarters|ground station|deploy(s|ed|ment)? satellites?|satellites? deployed)\b/i,
  // APOD posts are shown in the dedicated Picture of the Day section, not as news
  /^\s*APOD\s*:/i,
  // Non-articles
  /\b(podcasts?|webinars?|sponsored|newsletters?|giveaway|job opening|hiring)\b/i,
];

/** Matched against title + summary: business signals that should never be in an astronomy feed. */
const DENY_ANYWHERE: RegExp[] = [
  /\b(venture capital|series [a-d] funding|raised \$|raises \$|stock price|market cap|quarterly (results|earnings))\b/i,
  /\b(satellite internet|broadband constellation)\b/i,
];

/** Clickbait and pseudo-science. */
const CLICKBAIT: RegExp[] = [
  /you won'?t believe/i,
  /\bshocking\b/i,
  /mind-?blowing/i,
  /will blow your mind/i,
  /here'?s why/i,
  /what happens next/i,
  /\b(doomsday|nibiru|end of the world|apocalypse)\b/i,
  /\b(ufo|ufos|uap)\b/i,
  /\baliens? (found|spotted|confirmed|caught)\b/i,
  /!{2,}/,
];

// ─── Topic classification ──────────────────────────────────────────────────

const TOPIC_PATTERNS: Record<Topic, RegExp[]> = {
  "Celestial Events": [
    /\b(conjunction|occultation|planetary alignment|planet parade|alignment|eclipse|transit of|opposition|elongation|equinox|solstice)\b/i,
    /\b(meteor|meteorite|meteor shower|perseids?|geminids?|leonids?|quadrantids?|orionids?|lyrids?|eta aquarids?|taurids?|ursids?|fireball|bolide)\b/i,
    /\b(comet|comets)\b/i,
    /\b(supermoon|micromoon|full moon|new moon|blue moon|blood moon|beaver moon|harvest moon|wolf moon|cold moon)\b/i,
  ],
  Discoveries: [
    /\b(exoplanets?|habitable|habitability|biosignatures?|extraterrestrial|alien life|technosignature)\b/i,
    /\b(black holes?|neutron stars?|supernovae?|kilonova|pulsars?|magnetars?|quasars?|white dwarfs?|brown dwarfs?|red dwarfs?|fast radio bursts?|\bFRB\b)\b/i,
    /\b(galax(y|ies)|nebulae?|star clusters?|globular|milky way|cosmic web|big bang|early universe)\b/i,
    /\b(gravitational waves?|dark matter|dark energy|cosmic rays?|cosmology|cosmic microwave)\b/i,
  ],
  "Telescopes & Images": [
    /\b(james webb|jwst|webb telescope|hubble|chandra|euclid|vera c\.? rubin|rubin observatory|spherex|\bTESS\b|gaia|event horizon telescope|\bALMA\b|keck|very large telescope|\bVLT\b|\bELT\b|gemini observatory|noirlab|eso\b)\b/i,
    /\b(telescopes?|observatory|observatories|astrophotograph\w*|deep field|new image|stunning image|captured)\b/i,
  ],
  "Solar System": [
    /\b(mars|jupiter|saturn|uranus|neptune|venus|mercury|pluto|ceres|titan|europa|enceladus|ganymede|callisto|\bio\b|triton)\b/i,
    /\b(lunar|moon|moons)\b/i,
    /\b(asteroids?|near-earth|kuiper belt|oort cloud|trans-neptunian|dwarf planet|planetary)\b/i,
    /\b(solar storm|solar flare|solar wind|sunspots?|coronal mass|geomagnetic|aurora(s|e)?|northern lights|southern lights|solar activity|solar cycle|solar maximum)\b/i,
  ],
  Observing: [
    /\b(tonight|this week|this weekend|stargazing|stargazers?|skywatch\w*|sky guide|night sky|naked[- ]eye|binoculars?|dark sky|how to (see|watch|observe|find)|best time to (see|watch|observe)|what to (see|observe)|visible (from|in|tonight)|where to look)\b/i,
  ],
};

function topicHits(text: string): Record<Topic, number> {
  const out = {} as Record<Topic, number>;
  for (const t of TOPICS) {
    out[t] = TOPIC_PATTERNS[t].reduce((n, re) => n + (re.test(text) ? 1 : 0), 0);
  }
  return out;
}

/** Number of distinct astronomy keywords found in a text, across all topics. */
function countKeywords(text: string): number {
  const found = new Set<string>();
  for (const t of TOPICS) {
    for (const re of TOPIC_PATTERNS[t]) {
      const g = new RegExp(re.source, "gi");
      for (const m of text.matchAll(g)) found.add(m[0].toLowerCase());
    }
  }
  return found.size;
}

function pickTopic(title: string, text: string): Topic | null {
  const inTitle = topicHits(title);
  const inText = topicHits(text);
  let best: Topic | null = null;
  let bestScore = 0;
  for (const t of TOPICS) {
    const s = inTitle[t] * 3 + inText[t];
    if (s > bestScore) {
      bestScore = s;
      best = t;
    }
  }
  // "Observing" only wins if the title says so
  if (best === "Observing" && inTitle.Observing === 0) {
    const alt = TOPICS.filter((t) => t !== "Observing")
      .map((t) => ({ t, s: inTitle[t] * 3 + inText[t] }))
      .sort((a, b) => b.s - a.s)[0];
    if (alt && alt.s > 0) best = alt.t;
  }
  return bestScore > 0 ? best : null;
}

// ─── Source reliability ────────────────────────────────────────────────────

const TIER1 = /(nasa\.gov|jpl\.nasa|esa\.int|eso\.org|noirlab|stsci\.edu|webbtelescope|hubblesite|nature\.com|science\.org|iau\.org|ras\.ac\.uk|aas\.org|caltech|mit\.edu|harvard|cfa\.harvard|cnsa|isro\.gov|jaxa|nrao|chandra\.harvard|ligo|\.edu\b|nasa|esa\b|eso\b|noirlab|jpl)/i;
const TIER2 = /(skyandtelescope|earthsky|astronomy\.com|universetoday|space\.com|scientificamerican|phys\.org|newscientist|sciencedaily|sciencealert|livescience|spaceweather|in-the-sky|timeanddate|bbc\.|theguardian|nationalgeographic|arstechnica|physicsworld|quantamagazine)/i;

function reliability(a: Article): number {
  const blob = `${a.url} ${a.source}`;
  if (TIER1.test(blob)) return 10;
  if (TIER2.test(blob)) return 8;
  if (a.url) return 4;
  return 3;
}

// ─── Scoring ───────────────────────────────────────────────────────────────

const SIGNIFICANCE = /\b(first|discover(s|ed|y|ies)|confirms?|confirmed|detect(s|ed|ion)?|record|most distant|largest|smallest|unprecedented|breakthrough|unexpected|surprising|reveals?|evidence|new type|oldest|brightest|earliest|strong|major|powerful|severe|intense|massive|giant)\b/i;
const RARITY = /\b(rare|once in|century|decade|first-ever|historic|total (solar|lunar) eclipse|annular|interstellar|supernova|kilonova|supermoon|blue moon|conjunction|occultation|record-breaking|never before)\b/i;
const OBSERVATIONAL = /\b(naked[- ]eye|binoculars?|telescope|tonight|visible|photograph\w*|image|picture|view|skywatch\w*|stargaz\w*|auroras?|northern lights|night sky)\b/i;

function ageHours(a: Article, now: number): number | null {
  const t = Date.parse(a.publishedAt) || Date.parse(a.timestamp);
  if (!t) return null;
  return (now - t) / 3_600_000;
}

function timelinessPoints(hrs: number): number {
  if (hrs < 24) return 10;
  if (hrs < 72) return 8;
  if (hrs < 168) return 6;
  if (hrs < 336) return 3;
  if (hrs < 720) return 1;
  return 0;
}

const UPCOMING = /\b(will (be|peak|occur|pass|reach|appear|cross|illuminate|rise|grace)|upcoming|next (week|month|weekend)|this (week|weekend)|tonight|tomorrow|peaks? (on|in|this)|set to (peak|occur|pass)|expected to)\b/i;

export function scoreArticle(a: Article, now = Date.now()): { score: number; breakdown: ScoreBreakdown } {
  const title = a.title || "";
  const text = `${title} ${a.aiSummary || ""}`;
  const hits = topicHits(text);
  const relevance = Math.min(
    25,
    Math.min(15, countKeywords(title) * 6) + Math.min(10, countKeywords(a.aiSummary || "") * 2.5)
  );

  const sigHits = (title.match(new RegExp(SIGNIFICANCE.source, "gi")) || []).length;
  const sigBody = SIGNIFICANCE.test(a.aiSummary || "") ? 1 : 0;
  const significance = Math.min(20, sigHits * 8 + sigBody * 4 + (hits.Discoveries > 0 ? 6 : 0));

  const rarHits = (text.match(new RegExp(RARITY.source, "gi")) || []).length;
  const rarity = Math.min(20, rarHits * 7);

  const visual = Math.min(15, (a.imageUrl ? 7 : 0) + (OBSERVATIONAL.test(text) ? 8 : 0));

  const hrs = ageHours(a, now);
  const timeliness = hrs === null ? 0 : timelinessPoints(hrs);

  const rel = reliability(a);

  const breakdown: ScoreBreakdown = {
    relevance,
    significance,
    rarity,
    visual,
    timeliness,
    reliability: rel,
  };
  const score = Math.round(relevance + significance + rarity + visual + timeliness + rel);
  return { score: Math.min(100, score), breakdown };
}

// ─── Asteroids: only genuinely interesting flybys ──────────────────────────

function asteroidWorthy(a: Article): boolean {
  const text = `${a.title} ${a.aiSummary}`;
  const lunar = parseFloat((text.match(/(\d+(?:\.\d+)?)\s*lunar/i) || [])[1]);
  const size = parseFloat((text.match(/(\d+(?:\.\d+)?)\s*(?:meters|m\b)/i) || [])[1]);
  const hazardous = /potentially hazardous/i.test(text);
  if (!isNaN(lunar) && lunar <= 1.5) return true; // closer than ~1.5x Moon distance
  if (hazardous && !isNaN(lunar) && lunar <= 20 && !isNaN(size) && size >= 140) return true;
  return /\b(closest|record|notable|largest)\b/i.test(text);
}

// ─── Public API ────────────────────────────────────────────────────────────

/** Decide whether one article is eligible, and score it. */
export function evaluate(a: Article, now = Date.now()): Verdict {
  const title = (a.title || "").trim();
  const summary = (a.aiSummary || "").trim();
  const text = `${title} ${summary}`;

  if (!title && !summary) return { ok: false, reason: "empty" };

  // Verify dates
  const published = Date.parse(a.publishedAt) || Date.parse(a.timestamp);
  if (!published) return { ok: false, reason: "invalid-date" };
  if (published > now + 36 * 3_600_000) return { ok: false, reason: "future-dated" };

  // Hard exclusions: never enter the published feed
  if (a.category === "ISS" || a.type === "iss_crew") return { ok: false, reason: "excluded:iss-operations" };
  for (const re of DENY_TITLE) if (re.test(title)) return { ok: false, reason: `excluded:title:${re.source.slice(0, 24)}` };
  for (const re of DENY_ANYWHERE) if (re.test(text)) return { ok: false, reason: "excluded:business" };
  for (const re of CLICKBAIT) if (re.test(title)) return { ok: false, reason: "clickbait" };
  if (title.length > 0 && title.length < 15) return { ok: false, reason: "low-quality:short-title" };
  const letters = title.replace(/[^A-Za-z]/g, "");
  if (letters.length > 12 && letters === letters.toUpperCase()) return { ok: false, reason: "clickbait:all-caps" };

  // Asteroids need genuine observational interest
  if (a.category === "Asteroid" && !asteroidWorthy(a)) return { ok: false, reason: "routine-asteroid-pass" };

  // Must be about astronomy
  let topic: Topic | null = a.category === "APOD" ? "Telescopes & Images" : pickTopic(title, text);
  if (!topic) return { ok: false, reason: "off-topic" };
  if (a.category === "Asteroid") topic = "Solar System";

  const scored = scoreArticle(a, now);
  // A flyby that passed the "genuine observational interest" test earns a rarity bonus
  if (a.category === "Asteroid") {
    scored.breakdown.rarity = Math.min(20, scored.breakdown.rarity + 8);
    scored.score = Math.min(100, scored.score + 8);
  }
  const { score, breakdown } = scored;
  if (score < MIN_PUBLISH_SCORE) return { ok: false, reason: `low-score:${score}`, score, breakdown, topic };

  const timing: "upcoming" | "past" = UPCOMING.test(text) ? "upcoming" : "past";
  return { ok: true, reason: "ok", topic, score, breakdown, timing };
}

// ─── Duplicate detection ───────────────────────────────────────────────────

const STOP = new Set(
  "a an and are as at be by for from has have in into is it its of on or over that the their this to was were will with new says say after about study scientists astronomers researchers using how why what when where nasa".split(" ")
);

function tokens(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
  );
}

function similarity(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  return inter / Math.min(a.size, b.size);
}

/** Keep only the best-scoring article of each cluster of near-identical stories. */
export function dedupeStories<T extends Article & { editorialScore?: number }>(list: T[]): T[] {
  const sorted = [...list].sort((a, b) => (b.editorialScore || 0) - (a.editorialScore || 0));
  const kept: { item: T; tok: Set<string> }[] = [];
  const urls = new Set<string>();
  for (const item of sorted) {
    const url = (item.url || "").split("?")[0].replace(/\/$/, "");
    if (url && urls.has(url)) continue;
    const tok = tokens(item.title || item.aiSummary);
    const dup = kept.some((k) => similarity(tok, k.tok) >= 0.6 && tok.size >= 3);
    if (dup) continue;
    if (url) urls.add(url);
    kept.push({ item, tok });
  }
  return kept.map((k) => k.item);
}

/** Run the full gate: exclude → score → dedupe. Returns the eligible feed, best first. */
export function curate(articles: Article[], now = Date.now()): Article[] {
  const accepted: Article[] = [];
  for (const a of articles) {
    const v = evaluate(a, now);
    if (!v.ok) continue;
    accepted.push({
      ...a,
      topic: v.topic,
      editorialScore: v.score,
      timing: v.timing,
    });
  }
  const unique = dedupeStories(accepted);
  unique.sort((a, b) => {
    const dt = (Date.parse(b.publishedAt) || Date.parse(b.timestamp) || 0) - (Date.parse(a.publishedAt) || Date.parse(a.timestamp) || 0);
    return dt || (b.editorialScore || 0) - (a.editorialScore || 0);
  });
  return unique;
}
