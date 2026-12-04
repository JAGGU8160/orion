import type { Article, Category } from "./types";

// Live news sources. These are fetched ONLY by the ingestion job (lib/ingest.ts), never per visitor.
// Every fetcher throws on failure so the ingest job can record per-source health and retry.

const FETCH_TIMEOUT_MS = 8000;
const FUNDING_SKIP = /funding|raises|raised|valuation|investor|\bipo\b|acquisition|acquires|merger/i;

// Some publishers block hotlinking (403). Route those through a public image proxy.
const HOTLINK_BLOCKED = /^https?:\/\/(www\.)?(nasaspaceflight\.com|spaceflightnow\.com|[^/]*arstechnica\.net)\//i;
function proxyImage(url: string): string {
  if (!url || !HOTLINK_BLOCKED.test(url)) return url;
  return `https://images.weserv.nl/?url=${encodeURIComponent(url.replace(/^https?:\/\//i, ""))}&w=1000`;
}

function mk(p: Partial<Article> & { title: string; category: Category }): Article {
  const now = new Date().toISOString();
  return {
    timestamp: now,
    type: p.category.toLowerCase(),
    source: "",
    aiSummary: "",
    tweet: "",
    localNote: "",
    localRelevance: "medium",
    url: "",
    imageUrl: "",
    publishedAt: now,
    ...p,
  } as Article;
}


// ─── Primary astronomy RSS feeds ───────────────────────────────────────────
const RSS_FEEDS: { url: string; source: string; limit: number }[] = [
  { url: "https://earthsky.org/feed", source: "EarthSky", limit: 12 },
  { url: "https://skyandtelescope.org/astronomy-news/feed/", source: "Sky & Telescope", limit: 10 },
  { url: "https://www.universetoday.com/feed/", source: "Universe Today", limit: 10 },
  { url: "https://blogs.nasa.gov/watch_the_skies/feed/", source: "NASA Watch the Skies", limit: 8 },
  { url: "https://science.nasa.gov/feed/", source: "NASA Science", limit: 12 },
  { url: "https://www.eso.org/public/news/feed/", source: "ESO", limit: 6 },
  { url: "https://noirlab.edu/public/news/feed/", source: "NOIRLab", limit: 6 },
  { url: "https://phys.org/rss-feed/space-news/", source: "Phys.org", limit: 10 },
];

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…",
};
function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}
function stripHtml(s: string): string {
  return decode(decode(s).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}
function tag(block: string, name: string): string {
  const m = block.match(new RegExp(String.raw`<${name}[^>]*>([\s\S]*?)</${name}>`, "i"));
  return m ? m[1] : "";
}
function rssImage(block: string): string {
  const media = block.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i);
  if (media && /\.(jpe?g|png|webp)/i.test(media[1])) return decode(media[1]);
  const enc = block.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image/i);
  if (enc) return decode(enc[1]);
  const img = decode(block).match(/<img[^>]+src=["'](https?:[^"']+\.(?:jpe?g|png|webp)[^"']*)["']/i);
  return img ? img[1] : "";
}
function summarize(text: string, max = 320): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "));
  return (end > 120 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…").trim();
}

async function fetchRss(feed: { url: string; source: string; limit: number }): Promise<Article[]> {
  {
    const res = await fetch(feed.url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; OrionSpaceDigest/1.0)" },
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
    const out: Article[] = [];
    for (const block of items.slice(0, feed.limit)) {
      const title = stripHtml(tag(block, "title"));
      const link = stripHtml(tag(block, "link")) || (block.match(/<link[^>]+href=["']([^"']+)/i) || [])[1] || "";
      const when = Date.parse(stripHtml(tag(block, "pubDate")) || stripHtml(tag(block, "dc:date")));
      if (!title || !when) continue;
      const desc = stripHtml(tag(block, "description")) || stripHtml(tag(block, "content:encoded"));
      const iso = new Date(when).toISOString();
      out.push(
        mk({
          title,
          category: "General",
          source: feed.source,
          aiSummary: summarize(desc),
          url: link,
          imageUrl: proxyImage(rssImage(block)),
          timestamp: iso,
          publishedAt: iso,
        })
      );
    }
    return out;
  }
}

async function liveNews(): Promise<Article[]> {
  {
    const res = await fetch("https://api.spaceflightnewsapi.net/v4/articles?limit=40", {
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    return (d.results || [])
      .filter((r: any) => r.title && !FUNDING_SKIP.test(r.title) && !/^APOD:/i.test(r.title))
      .map((r: any) => {
        const summary = String(r.summary || "").replace(/\s+/g, " ").trim();
        return mk({
          title: r.title,
          category: "General",
          source: r.news_site || "Spaceflight News",
          aiSummary: summary.length > 300 ? summary.slice(0, 297) + "..." : summary,
          url: r.url,
          imageUrl: proxyImage(r.image_url || ""),
          timestamp: r.published_at,
          publishedAt: r.published_at,
        });
      });
  }
}

async function liveAsteroids(): Promise<Article[]> {
  {
    const key = process.env.NASA_API_KEY || "DEMO_KEY";
    const today = new Date().toISOString().slice(0, 10);
    const res = await fetch(
      `https://api.nasa.gov/neo/rest/v1/feed?start_date=${today}&end_date=${today}&api_key=${key}`,
      { cache: "no-store", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    const list: any[] = Object.values(d.near_earth_objects || {}).flat() as any[];
    return list
      .map((a) => {
        const ca = a.close_approach_data?.[0];
        const lunar = ca ? parseFloat(ca.miss_distance?.lunar) : NaN;
        const size = Math.round(
          ((a.estimated_diameter?.meters?.estimated_diameter_min || 0) +
            (a.estimated_diameter?.meters?.estimated_diameter_max || 0)) / 2
        );
        return { a, lunar, size, ca };
      })
      .filter((x) => !isNaN(x.lunar))
      .sort((x, y) => x.lunar - y.lunar)
      .slice(0, 3)
      .map(({ a, lunar, size, ca }) => {
        const name = String(a.name).replace(/[()]/g, "").trim();
        return mk({
          title: `Asteroid (${name}) passes Earth`,
          category: "Asteroid",
          source: "NASA NeoWs",
          aiSummary: `Asteroid (${name}), ~${size} meters, passes ${lunar.toFixed(1)} lunar distances from Earth on ${today}.${
            a.is_potentially_hazardous_asteroid ? " Potentially hazardous." : ""
          }`,
          url: a.nasa_jpl_url || "",
        });
      });
  }
}

async function liveIss(): Promise<Article | null> {
  {
    const res = await fetch("http://api.open-notify.org/astros.json", { cache: "no-store", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    const crew = (d.people || []).filter((p: any) => p.craft === "ISS");
    if (!crew.length) return null;
    return mk({
      title: `ISS crew (${crew.length})`,
      category: "ISS",
      type: "iss_crew",
      source: "Open Notify",
      aiSummary: `${crew.length} humans are in space aboard the ISS: ${crew.map((p: any) => p.name).join(", ")}.`,
    });
  }
}

/** One ingestable source. `minIntervalMs` throttles slow-changing sources (and NASA's rate limit). */
export interface LiveSource {
  name: string;
  kind: "news" | "asteroids" | "iss" | "apod";
  minIntervalMs: number;
  run: () => Promise<Article[]>;
}

export const LIVE_SOURCES: LiveSource[] = [
  ...RSS_FEEDS.map((f): LiveSource => ({ name: f.source, kind: "news", minIntervalMs: 0, run: () => fetchRss(f) })),
  { name: "Spaceflight News", kind: "news", minIntervalMs: 0, run: liveNews },
  { name: "NASA NeoWs", kind: "asteroids", minIntervalMs: 60 * 60_000, run: liveAsteroids },
  { name: "Open Notify (ISS)", kind: "iss", minIntervalMs: 60 * 60_000, run: async () => { const i = await liveIss(); return i ? [i] : []; } },
  { name: "NASA APOD", kind: "apod", minIntervalMs: 60 * 60_000, run: async () => { const a = await fetchLiveApod(); if (!a) throw new Error("no APOD found"); return [a]; } },
];

// Today's APOD via Spaceflight News (NASA's APOD API currently returns a logo/500 at times).
export async function fetchLiveApod(): Promise<Article | null> {
  {
    const res = await fetch("https://api.spaceflightnewsapi.net/v4/articles?search=APOD&limit=10", {
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    const r = (d.results || []).find(
      (x: any) => /^APOD:/i.test(x.title) && x.image_url && !/logo/i.test(x.image_url)
    );
    if (!r) return null;
    const m = r.title.match(/^APOD:\s*(\d{4}\s+\w+\s+\d{1,2})\s*[–-]\s*(.+)$/i);
    const title = m ? m[2] : r.title.replace(/^APOD:\s*/i, "");
    let summary = `NASA's Astronomy Picture of the Day${m ? " for " + m[1] : ""}.`;
    try {
      const k = process.env.NASA_API_KEY || "DEMO_KEY";
      const a = await fetch(`https://api.nasa.gov/planetary/apod?api_key=${k}`, { cache: "no-store", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      if (a.ok) {
        const j = await a.json();
        if (j?.explanation && j.title && title.toLowerCase().includes(String(j.title).toLowerCase().slice(0, 12)))
          summary = String(j.explanation).slice(0, 400);
      }
    } catch {}
    return mk({
      title: "NASA Picture of the Day: " + title,
      category: "APOD",
      type: "apod",
      source: "NASA APOD",
      aiSummary: summary,
      url: r.image_url,
      imageUrl: r.image_url,
      publishedAt: r.published_at,
    });
  }
}
