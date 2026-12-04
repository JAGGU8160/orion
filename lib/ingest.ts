/**
 * Background news ingestion.
 *
 * `runIngest()` really fetches every source (no framework cache involved), merges the results into one
 * persisted snapshot and stores it. It is called by the secured /api/refresh route (driven by an external
 * cron) and, as a safety net, by the read path when the snapshot has gone stale.
 *
 * Guarantees:
 *  - stories are de-duplicated by canonical URL;
 *  - a failed source never removes what we already have, and older data never replaces newer data;
 *  - only one ingest runs at a time (lock), so overlapping triggers are harmless;
 *  - every run logs one JSON line (time, per-source fetched/new/filtered counts, errors).
 */
import type { Article } from "./types";
import { LIVE_SOURCES } from "./live";
import { evaluate } from "./editorial";
import { storeGet, storeLock, storeSet, storeUnlock, storeMode } from "./store";

const SNAPSHOT_KEY = "orion:news:snapshot:v1";
const LOCK_KEY = "orion:news:ingest-lock";
const LOCK_TTL_SEC = 90;
const RETENTION_MS = 30 * 24 * 3_600_000;
const MAX_ITEMS = 300;
const MAX_BYTES = 900_000; // Upstash free tier request limit is 1 MB
const ATTEMPTS = 2;
const FAIL_BACKOFF_MS = 10 * 60_000;

export interface SourceHealth {
  ok: boolean;
  /** Last attempt (ISO) */
  fetchedAt: string;
  /** Last successful fetch (ISO) */
  lastOkAt: string | null;
  fetched: number;
  newItems: number;
  /** Fetched items the editorial gate would not publish */
  filtered: number;
  error: string | null;
  ms: number;
  skipped?: boolean;
}

export interface Snapshot {
  version: 1;
  /** Monotonic: never decreases. Changes whenever a run writes. */
  generatedAt: string;
  lastAttemptAt: string;
  /** Last run in which at least half of the news sources answered */
  lastSuccessAt: string | null;
  items: Article[];
  asteroids: Article[];
  iss: Article | null;
  apod: Article | null;
  sources: Record<string, SourceHealth>;
}

export interface IngestReport {
  ok: boolean;
  skipped?: "locked";
  store: string;
  startedAt: string;
  ms: number;
  fetched: number;
  newItems: number;
  total: number;
  sources: Record<string, SourceHealth>;
}

const EMPTY: Snapshot = {
  version: 1,
  generatedAt: new Date(0).toISOString(),
  lastAttemptAt: new Date(0).toISOString(),
  lastSuccessAt: null,
  items: [],
  asteroids: [],
  iss: null,
  apod: null,
  sources: {},
};

/** Lower-cased host without www, https, no hash, no tracking params, no trailing slash. */
export function canonicalUrl(raw: string): string {
  if (!raw) return "";
  try {
    const u = new URL(raw.trim());
    u.hash = "";
    u.protocol = "https:";
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, "");
    for (const k of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_|ref$|source$|cmp$|ocid$)/i.test(k)) u.searchParams.delete(k);
    }
    u.searchParams.sort();
    if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, "");
    const s = u.toString();
    return s.endsWith("/") && u.pathname === "/" && !u.search ? s.slice(0, -1) : s;
  } catch {
    return raw.trim();
  }
}

const key = (a: Article) => canonicalUrl(a.url) || "t:" + a.title.toLowerCase().replace(/\s+/g, " ").trim();
const when = (a: Article) => Date.parse(a.publishedAt) || Date.parse(a.timestamp) || 0;

/** Union by canonical URL. An existing story is only replaced by an incoming copy that is not older. */
export function mergeItems(existing: Article[], incoming: Article[], now = Date.now()): Article[] {
  const map = new Map<string, Article>();
  for (const a of existing) map.set(key(a), a);
  for (const a of incoming) {
    const k = key(a);
    const old = map.get(k);
    if (!old || when(a) >= when(old)) map.set(k, a);
  }
  return [...map.values()]
    .filter((a) => when(a) >= now - RETENTION_MS)
    .sort((a, b) => when(b) - when(a))
    .slice(0, MAX_ITEMS);
}

export async function readSnapshot(): Promise<Snapshot> {
  try {
    const raw = await storeGet(SNAPSHOT_KEY);
    if (!raw) return { ...EMPTY };
    const s = JSON.parse(raw) as Snapshot;
    return s.version === 1 ? s : { ...EMPTY };
  } catch (e) {
    console.error(JSON.stringify({ evt: "snapshot_read_error", error: String(e) }));
    return { ...EMPTY };
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let i = 0; i < ATTEMPTS; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (i < ATTEMPTS - 1) await sleep(600 * (i + 1));
    }
  }
  throw last;
}

export async function runIngest(opts: { force?: boolean } = {}): Promise<IngestReport> {
  const t0 = Date.now();
  const startedAt = new Date(t0).toISOString();
  const base = { store: storeMode, startedAt };

  if (!(await storeLock(LOCK_KEY, LOCK_TTL_SEC))) {
    console.log(JSON.stringify({ evt: "ingest_skipped", reason: "locked", at: startedAt }));
    return { ...base, ok: true, skipped: "locked", ms: 0, fetched: 0, newItems: 0, total: 0, sources: {} };
  }

  try {
    const prev = await readSnapshot();
    const known = new Set(prev.items.map(key));
    const sources: Record<string, SourceHealth> = { ...prev.sources };
    let news: Article[] = [];
    let asteroids = prev.asteroids;
    let iss = prev.iss;
    let apod = prev.apod;

    await Promise.all(
      LIVE_SOURCES.map(async (src) => {
        const before = prev.sources[src.name];
        const lastOk = before?.lastOkAt ? Date.parse(before.lastOkAt) : 0;
        const lastTry = before?.fetchedAt ? Date.parse(before.fetchedAt) : 0;
        const dueOk = Date.now() - lastOk < src.minIntervalMs;
        // a failing throttled source (e.g. NASA 429) backs off for 10 minutes instead of being hammered
        const backoff = before && !before.ok && Date.now() - lastTry < FAIL_BACKOFF_MS;
        if (!opts.force && src.minIntervalMs && (dueOk || backoff)) {
          sources[src.name] = { ...before, skipped: true };
          return;
        }
        const s0 = Date.now();
        try {
          const items = await withRetry(src.run);
          const nowIso = new Date().toISOString();
          const filtered = items.filter((a) => !evaluate(a).ok).length;
          const horizon = Date.now() - RETENTION_MS;
          const fresh = src.kind === "news" ? new Set(items.filter((a) => when(a) >= horizon && !known.has(key(a))).map(key)).size : items.length;
          sources[src.name] = {
            ok: true, fetchedAt: nowIso, lastOkAt: nowIso, fetched: items.length,
            newItems: fresh, filtered, error: null, ms: Date.now() - s0,
          };
          if (src.kind === "news") news = news.concat(items);
          else if (src.kind === "asteroids") asteroids = items;
          else if (src.kind === "iss") iss = items[0] || null;
          else if (src.kind === "apod" && items[0] && (!apod || when(items[0]) >= when(apod))) apod = items[0];
        } catch (e) {
          sources[src.name] = {
            ok: false, fetchedAt: new Date().toISOString(), lastOkAt: before?.lastOkAt ?? null,
            fetched: 0, newItems: 0, filtered: 0, ms: Date.now() - s0,
            error: e instanceof Error ? e.message : String(e),
          };
        }
      })
    );

    const nowMs = Date.now();
    let items = mergeItems(prev.items, news, nowMs);
    const newsSources = LIVE_SOURCES.filter((s) => s.kind === "news");
    const okNews = newsSources.filter((s) => sources[s.name]?.ok && !sources[s.name]?.skipped).length;
    const success = okNews >= Math.ceil(newsSources.length / 2);
    const nowIso = new Date(nowMs).toISOString();

    const snap: Snapshot = {
      version: 1,
      // never move backwards, even if clocks differ between instances
      generatedAt: new Date(Math.max(nowMs, Date.parse(prev.generatedAt) || 0)).toISOString(),
      lastAttemptAt: nowIso,
      lastSuccessAt: success ? nowIso : prev.lastSuccessAt,
      items, asteroids, iss, apod, sources,
    };
    let json = JSON.stringify(snap);
    while (json.length > MAX_BYTES && items.length > 50) {
      items = items.slice(0, Math.floor(items.length * 0.85));
      snap.items = items;
      json = JSON.stringify(snap);
    }
    await storeSet(SNAPSHOT_KEY, json);

    const fetched = Object.values(sources).reduce((n, s) => n + (s.skipped ? 0 : s.fetched), 0);
    const newItems = Object.values(sources).reduce((n, s) => n + (s.skipped ? 0 : s.newItems), 0);
    const report: IngestReport = { ...base, ok: success, ms: Date.now() - t0, fetched, newItems, total: items.length, sources };
    console.log(
      JSON.stringify({
        evt: "ingest_done", at: nowIso, ok: success, store: storeMode, ms: report.ms, fetched, newItems,
        total: items.length, bytes: json.length,
        sources: Object.fromEntries(
          Object.entries(sources).map(([n, s]) => [n, s.skipped ? "skipped" : s.ok ? { fetched: s.fetched, new: s.newItems, filtered: s.filtered, ms: s.ms } : { error: s.error }])
        ),
      })
    );
    return report;
  } catch (e) {
    console.error(JSON.stringify({ evt: "ingest_failed", at: new Date().toISOString(), error: e instanceof Error ? e.message : String(e) }));
    throw e;
  } finally {
    try {
      await storeUnlock(LOCK_KEY);
    } catch {}
  }
}

/** Snapshot older than this triggers a self-healing ingest on the read path (cron should keep it far fresher). */
export const STALE_AFTER_MS = 12 * 60_000;

export async function getFreshSnapshot(): Promise<Snapshot> {
  let snap = await readSnapshot();
  const age = Date.now() - (Date.parse(snap.lastAttemptAt) || 0);
  if (age > STALE_AFTER_MS) {
    try {
      await runIngest();
      snap = await readSnapshot();
    } catch {
      /* serve what we have; status will show DELAYED */
    }
  }
  return snap;
}
