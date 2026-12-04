import { canonicalUrl, mergeItems } from "../lib/ingest";
import type { Article } from "../lib/types";

let fail = 0;
const check = (n: string, ok: boolean, d = "") => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}  ${d}`); };
const mk = (url: string, iso: string, title = "t"): Article => ({
  timestamp: iso, type: "general", source: "s", title, aiSummary: "", tweet: "", localNote: "",
  category: "General", localRelevance: "medium", url, imageUrl: "", publishedAt: iso,
});
const now = Date.parse("2026-12-04T12:00:00Z");

// canonical URL
check("strips utm + www + hash + trailing slash",
  canonicalUrl("http://www.Example.com/a/b/?utm_source=x&id=2#top") === "https://example.com/a/b?id=2");
check("same story, different tracking → same key",
  canonicalUrl("https://earthsky.org/x/?utm_medium=rss") === canonicalUrl("https://www.earthsky.org/x"));

// dedupe by canonical URL
const m1 = mergeItems([mk("https://a.com/1", "2026-12-04T10:00:00Z")], [mk("https://www.a.com/1/?utm_x=1", "2026-12-04T10:00:00Z"), mk("https://a.com/2", "2026-12-04T11:00:00Z")], now);
check("dedupes by canonical URL", m1.length === 2, `got ${m1.length}`);

// never older than what we have
const m2 = mergeItems([mk("https://a.com/1", "2026-12-04T10:00:00Z", "new title")], [mk("https://a.com/1", "2026-12-03T10:00:00Z", "stale title")], now);
check("older copy never replaces newer", m2[0].title === "new title");

// a failed source (empty incoming) keeps existing data
const m3 = mergeItems([mk("https://a.com/1", "2026-12-04T10:00:00Z")], [], now);
check("empty incoming keeps existing", m3.length === 1);

// sorted newest first by UTC publication time, mixed offsets irrelevant (ISO UTC)
const m4 = mergeItems([], [mk("https://a.com/1", "2026-12-04T08:00:00Z"), mk("https://a.com/2", "2026-12-04T11:30:00Z"), mk("https://a.com/3", "2026-12-04T09:15:00Z")], now);
check("sorted newest first", m4.map((a) => a.url).join() === "https://a.com/2,https://a.com/3,https://a.com/1");

// retention
const m5 = mergeItems([], [mk("https://a.com/old", "2026-10-01T00:00:00Z")], now);
check("drops >30 day old", m5.length === 0);

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
