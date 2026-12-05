import type { Article, DigestBuckets } from "./types";
import { getFreshSnapshot, type Snapshot } from "./ingest";
import { curate, MIN_TOP_STORY_SCORE } from "./editorial";
import {
  computeMoonPhase,
  computeObservationQuality,
  computeSpacePulse,
  extractViewingTime,
  parseAsteroid,
  readingTime,
  storyExcitement,
  trendingTopics
} from "./insights";
import { planetsTonight } from "./planets";

function inferIssCount(text: string): number {
  const m =
    text.match(/(\d+)\s+humans?\s+are\s+in\s+space/i) ||
    text.match(/ISS crew\s*\((\d+)\)/i) ||
    text.match(/crew\s+of\s+(\d+)/i);
  return m ? parseInt(m[1], 10) : 0;
}

export async function fetchDigest(): Promise<DigestBuckets> {
  return buildDigest(await getFreshSnapshot());
}

/** Everything the page shows, derived from the persisted snapshot. No network calls happen here. */
export function buildDigest(snap: Snapshot): DigestBuckets {
  // Articles older than 30 days are dropped; everything else must pass the editorial gate.
  const THIRTY_DAYS_AGO = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const merged: Article[] = [...snap.items, ...snap.asteroids, ...(snap.iss ? [snap.iss] : [])];
  const fresh = merged.filter((a) => (Date.parse(a.timestamp) || 0) >= THIRTY_DAYS_AGO);

  // Non-feed data used by widgets (taken before the gate, which excludes ISS operations news)
  const iss = fresh.find((a) => a.category === "ISS" || a.type === "iss_crew") || null;

  // EDITORIAL GATE: exclude (launch / industry / business / off-topic / clickbait),
  // verify dates, score 0-100, remove duplicate stories. Excluded items never get past here.
  const deduped: Article[] = curate(fresh);

  for (const a of deduped) {
    a.excitementScore = storyExcitement(a);
    a.readingTime = readingTime(a.aiSummary);
  }

  // The Sky Tonight note used to come from the Google Sheet; the live path no longer reads it.
  const localSky: Article[] = [];
  const apod: Article | null = snap.apod;
  const asteroids = deduped.filter(
    (a) => a.category === "Asteroid" || a.type === "asteroid"
  );
  const generalNews = deduped.filter((a) => a.category === "General");

  // Top Stories: up to 5 of the best-scoring recent stories. Never padded with weak stories:
  // if only two qualify, only two are shown.
  const FOURTEEN_DAYS_AGO = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const topStoryCandidates = deduped
    .filter((a) => {
      const ts = Date.parse(a.publishedAt) || Date.parse(a.timestamp) || 0;
      return (
        a.category !== "APOD" &&
        a.category !== "Asteroid" &&
        (a.url || a.imageUrl) &&
        a.title &&
        (a.editorialScore || 0) >= MIN_TOP_STORY_SCORE &&
        ts >= FOURTEEN_DAYS_AGO
      );
    })
    .sort((a, b) => (b.editorialScore || 0) - (a.editorialScore || 0));
  const topStories = topStoryCandidates.slice(0, 5);
  // The featured (first) story should have an image if any top story does
  const imgIdx = topStories.findIndex((a) => a.imageUrl);
  if (imgIdx > 0) topStories.unshift(...topStories.splice(imgIdx, 1));

  // Insights
  const moon = computeMoonPhase();
  // Only trust the Sky Tonight note if it is recent; otherwise do not show stale "tonight" data
  const skyTs = Date.parse(localSky[0]?.timestamp || "") || 0;
  const featuredLocalSky = Date.now() - skyTs < 20 * 3_600_000 ? localSky[0] : undefined;
  const hasLocalSky = !!featuredLocalSky;
  const observationQuality = computeObservationQuality(moon, hasLocalSky);
  // Computed from orbital elements (lib/planets.ts); no longer parsed from the sheet's note
  const visiblePlanets = planetsTonight();
  const viewingTime = featuredLocalSky
    ? extractViewingTime(featuredLocalSky.localNote + " " + featuredLocalSky.aiSummary)
    : null;
  const issCrewCount = iss ? inferIssCount(iss.aiSummary + " " + iss.title) : 0;
  const pulse = computeSpacePulse(deduped);
  const trending = trendingTopics(deduped, 5);
  const asteroidInsights = asteroids.map(parseAsteroid);

  const newest = deduped.find((a) => a.category !== "Asteroid");
  const lastUpdated = newest?.publishedAt || deduped[0]?.timestamp || snap.generatedAt;
  const srcs = Object.entries(snap.sources);

  return {
    all: deduped,
    localSky,
    apod,
    asteroids,
    iss,
    generalNews,
    topStories,
    lastUpdated,
    generatedAt: snap.generatedAt,
    lastSuccessAt: snap.lastSuccessAt,
    lastAttemptAt: snap.lastAttemptAt,
    health: { ok: srcs.filter(([, h]) => h.ok).length, total: srcs.length, failing: srcs.filter(([, h]) => !h.ok).map(([n]) => n) },
    pulse,
    moon,
    observationQuality,
    visiblePlanets,
    viewingTime,
    issCrewCount,
    trending,
    asteroidInsights
  };
}
