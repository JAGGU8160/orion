"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Article } from "@/lib/types";
import TopStories from "./TopStories";
import LatestNews from "./LatestNews";

/**
 * Keeps the news lists fresh in the browser without reloads:
 *  - polls /api/news every POLL_MS, one request at a time (the next poll is scheduled only after the
 *    previous one finishes), paused while the tab is hidden;
 *  - refetches immediately when the tab becomes visible again or the connection returns;
 *  - ignores any response older than what is already shown (generatedAt only moves forward);
 *  - never swaps the list under a reader: when they are scrolled down, new stories wait behind a
 *    "N new stories" pill; at the very top they are applied straight away.
 */
const POLL_MS = 150_000;
const REVISIT_MIN_MS = 15_000;
const LIVE_WINDOW_MS = 15 * 60_000;

interface Payload {
  generatedAt: string;
  lastSuccessAt: string | null;
  lastAttemptAt: string;
  articles: Article[];
  topStories: Article[];
  health: { ok: number; total: number; failing: string[] };
}

export type FreshnessState = "live" | "updating" | "delayed" | "offline";

interface Ctx {
  articles: Article[];
  topStories: Article[];
  pending: number;
  applyPending: () => void;
  refresh: () => void;
  refreshing: boolean;
  lastSuccessAt: string | null;
  lastCheckedAt: number;
  pollError: boolean;
  health: Payload["health"];
}

const LiveCtx = createContext<Ctx | null>(null);
export const useLiveNews = () => useContext(LiveCtx);

const keyOf = (a: Article) => a.url || a.title;

export function LiveNewsProvider({ initial, children }: { initial: Payload; children: React.ReactNode }) {
  const [shown, setShown] = useState<Payload>(initial);
  const [incoming, setIncoming] = useState<Payload | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pollError, setPollError] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState(0);

  const shownRef = useRef(shown);
  shownRef.current = shown;
  const inFlight = useRef(false);
  const lastRun = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const run = useCallback(async () => {
    if (inFlight.current) return; // never overlap requests
    inFlight.current = true;
    lastRun.current = Date.now();
    setRefreshing(true);
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch("/api/news", { cache: "no-store", signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const p = (await res.json()) as Payload;
      if (!Array.isArray(p.articles)) throw new Error("bad payload");
      setPollError(false);
      setLastCheckedAt(Date.now());
      const cur = shownRef.current;
      // never go backwards: ignore anything generated before what we already show
      if (Date.parse(p.generatedAt) < Date.parse(cur.generatedAt)) return;
      const known = new Set(cur.articles.map(keyOf));
      const fresh = p.articles.filter((a) => !known.has(keyOf(a))).length;
      const status = { lastSuccessAt: p.lastSuccessAt, lastAttemptAt: p.lastAttemptAt, health: p.health, generatedAt: p.generatedAt };
      if (fresh === 0) {
        // same stories: only refresh status fields and refined ordering/scoring
        setShown({ ...cur, ...status, articles: p.articles, topStories: p.topStories });
        setIncoming(null);
      } else if (window.scrollY < 120) {
        setShown(p);
        setIncoming(null);
      } else {
        setShown({ ...cur, ...status }); // status stays honest; the list waits for the reader
        setIncoming(p);
      }
    } catch {
      setPollError(true);
      setLastCheckedAt(Date.now());
    } finally {
      clearTimeout(to);
      inFlight.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const schedule = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        if (document.visibilityState === "visible") await run();
        schedule();
      }, POLL_MS);
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRun.current > REVISIT_MIN_MS) void run();
      schedule();
    };
    const onOnline = () => void run();
    // first check shortly after load: the server-rendered page may be a few minutes old
    const first = setTimeout(() => void run(), 4_000);
    schedule();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      clearTimeout(first);
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [run]);

  const applyPending = useCallback(() => {
    setIncoming((p) => {
      if (p) setShown(p);
      return null;
    });
  }, []);

  const pending = useMemo(() => {
    if (!incoming) return 0;
    const known = new Set(shown.articles.map(keyOf));
    return incoming.articles.filter((a) => !known.has(keyOf(a))).length;
  }, [incoming, shown.articles]);

  const value: Ctx = {
    articles: shown.articles,
    topStories: shown.topStories,
    pending,
    applyPending,
    refresh: () => void run(),
    refreshing,
    lastSuccessAt: shown.lastSuccessAt,
    lastCheckedAt,
    pollError,
    health: shown.health,
  };
  return <LiveCtx.Provider value={value}>{children}</LiveCtx.Provider>;
}

export function LiveTopStories() {
  const live = useLiveNews();
  if (!live || live.topStories.length === 0) return null;
  return (
    <section id="stories" className="section-stripe">
      <TopStories stories={live.topStories} />
    </section>
  );
}

export function LiveLatestNews({ fallback }: { fallback: Article[] }) {
  const live = useLiveNews();
  return <LatestNews articles={live ? live.articles : fallback} headerExtra={<LiveStatus />} />;
}

const IST = "Asia/Kolkata";
export function formatIst(iso: string | number): string {
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit", hour12: true });
}

function ago(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
}

/** LIVE only while the last successful ingest is recent AND our last check worked. Never optimistic. */
export function LiveStatus() {
  const live = useLiveNews();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!live || now === null) return null;

  const okAt = live.lastSuccessAt ? Date.parse(live.lastSuccessAt) : 0;
  const age = okAt ? now - okAt : Infinity;
  const state: FreshnessState = live.refreshing
    ? "updating"
    : live.pollError
      ? "offline"
      : age < LIVE_WINDOW_MS
        ? "live"
        : "delayed";

  const meta = {
    live: { label: "LIVE", dot: "bg-emerald-400", text: "text-emerald-400" },
    updating: { label: "UPDATING", dot: "bg-sky-400 animate-pulse", text: "text-sky-400" },
    delayed: { label: "DELAYED", dot: "bg-amber-400", text: "text-amber-400" },
    offline: { label: "OFFLINE", dot: "bg-red-400", text: "text-red-400" },
  }[state];

  const detail = okAt ? `Updated ${formatIst(okAt)} IST · ${ago(age)}` : "No successful update yet";
  const title =
    `${meta.label}. Last successful source update: ${okAt ? new Date(okAt).toISOString() : "never"}. ` +
    `Sources answering: ${live.health.ok}/${live.health.total}` +
    (live.health.failing.length ? ` (failing: ${live.health.failing.join(", ")})` : "") +
    (live.pollError ? ". Could not reach the server on the last check." : "");

  return (
    <div className="flex items-center gap-2 text-[11px] font-mono shrink-0" title={title} aria-live="polite">
      <span className={`inline-flex items-center gap-1.5 ${meta.text}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
        {meta.label}
      </span>
      <span className="hidden sm:inline text-ink-dim">{detail}</span>
      <button
        type="button"
        onClick={live.refresh}
        disabled={live.refreshing}
        className="chip !py-0.5 !px-2 text-[10px] disabled:opacity-50"
        aria-label="Check for new stories"
      >
        ↻ Refresh
      </button>
    </div>
  );
}

/** Fixed pill shown only while new stories are waiting and the reader is scrolled down. */
export function NewStoriesPill() {
  const live = useLiveNews();
  if (!live || live.pending === 0) return null;
  return (
    <button
      type="button"
      onClick={() => {
        live.applyPending();
        window.scrollTo({ top: document.getElementById("feed")?.offsetTop ?? 0, behavior: "smooth" });
      }}
      className="fixed left-1/2 -translate-x-1/2 top-20 z-50 chip chip-active shadow-lg px-4 py-1.5 text-xs"
    >
      ↑ {live.pending} new {live.pending === 1 ? "story" : "stories"}
    </button>
  );
}
