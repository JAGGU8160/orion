"use client";

import { AnimatePresence, motion } from "framer-motion";
import NoImage from "./NoImage";
import { useEffect, useMemo, useState } from "react";
import type { Article } from "@/lib/types";
import type { Topic } from "@/lib/editorial";
import Highlight from "./Highlight";
import { relativeTime } from "@/lib/insights";
import { categoryColor, categoryIcon, categoryLabel, type CatKey } from "@/lib/categories";

function openArticle(article: Article) {
  window.dispatchEvent(new CustomEvent("orion:article-open", { detail: article }));
}

function googleSearchHref(title: string, source: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(title + " " + source)}`;
}

const FILTERS: { key: "All" | Topic; label: string; icon: string }[] = [
  { key: "All", label: "All", icon: "✦" },
  { key: "Celestial Events", label: "Celestial Events", icon: "🌙" },
  { key: "Discoveries", label: "Discoveries", icon: "🌌" },
  { key: "Telescopes & Images", label: "Telescopes & Images", icon: "🔭" },
  { key: "Solar System", label: "Solar System", icon: "🪐" },
  { key: "Observing", label: "Observing", icon: "👁" }
];

const STANDARD_PAGE = 6;

export default function LatestNews({ articles, headerExtra }: { articles: Article[]; headerExtra?: React.ReactNode }) {
  const [active, setActive] = useState<"All" | Topic>("All");
  const [query, setQuery] = useState("");
  const [extraPages, setExtraPages] = useState(1);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const m = window.location.hash.match(/#q=([^&]+)/);
    if (m) setQuery(decodeURIComponent(m[1]));
    const onSearch = (e: Event) => {
      const ev = e as CustomEvent<string>;
      setQuery(ev.detail || "");
      setExtraPages(1);
    };
    const onCategory = (e: Event) => {
      const ev = e as CustomEvent<string | null>;
      const c = ev.detail;
      setExtraPages(1);
      if (!c) setActive("All");
      else if (FILTERS.some((f) => f.key === c)) setActive(c as Topic);
    };
    window.addEventListener("orion:search", onSearch);
    window.addEventListener("orion:category", onCategory);
    return () => {
      window.removeEventListener("orion:search", onSearch);
      window.removeEventListener("orion:category", onCategory);
    };
  }, []);

  const available = useMemo(() => {
    const set = new Set<string>(articles.map((a) => a.topic || ""));
    return FILTERS.filter((f) => f.key === "All" || set.has(f.key));
  }, [articles]);

  const filtered = useMemo(() => {
    let result = articles;
    if (active !== "All") result = result.filter((a) => a.topic === active);
    const q = query.trim().toLowerCase();
    if (q) {
      result = result.filter((a) =>
        (a.title + " " + a.aiSummary + " " + a.source + " " + a.localNote)
          .toLowerCase()
          .includes(q)
      );
    }
    return result;
  }, [articles, active, query]);

  const matchCount = query.trim() ? filtered.length : 0;

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("orion:search-results", {
        detail: { count: matchCount, query }
      })
    );
  }, [matchCount, query]);

  if (articles.length === 0) return null;

  // Editorial split: 1 featured, 2 medium, rest standard
  const featured = filtered[0];
  const medium = filtered.slice(1, 3);
  const allStandard = filtered.slice(3);
  const standardVisible = allStandard.slice(0, extraPages * STANDARD_PAGE);
  const hasMore = standardVisible.length < allStandard.length;

  return (
    <div className="container mx-auto px-5 max-w-6xl">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <span className="section-title">// Latest News</span>
        <span className="h-px flex-1 bg-gradient-to-r from-neon-cyan/40 to-transparent" />
        {headerExtra}
        {query && (
          <span className="chip chip-active text-[10px]">
            ✦ &ldquo;{query}&rdquo; · {filtered.length}
          </span>
        )}
      </div>

      <div className="swipe-row -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:mb-8 sm:flex-wrap sm:px-0">
        {available.map((f) => {
          const isActive = active === f.key;
          const color =
            f.key === "All"
              ? "rgb(var(--neon-cyan))"
              : categoryColor(f.key as Topic);
          return (
            <button
              key={f.key}
              onClick={() => {
                setActive(f.key);
                setExtraPages(1);
                window.dispatchEvent(
                  new CustomEvent("orion:category", {
                    detail: f.key === "All" ? null : f.key
                  })
                );
              }}
              className="chip shrink-0 whitespace-nowrap"
              style={
                isActive
                  ? {
                      color,
                      borderColor: color,
                      background: `${color.replace(")", " / 0.1)").replace("rgb(", "rgb(")}`
                    }
                  : undefined
              }
            >
              <span aria-hidden>{f.icon}</span>
              {f.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState query={query} />
      ) : (
        <div className="space-y-3.5 sm:space-y-6">
          {/* Featured card */}
          {featured && (
            <FeaturedCard article={featured} query={query} matchId={query.trim() ? 0 : undefined} />
          )}

          {/* Medium cards */}
          {medium.length > 0 && (
            <div className="grid md:grid-cols-2 gap-3.5 sm:gap-5">
              {medium.map((a, i) => (
                <MediumCard
                  key={(a.url || a.title) + i}
                  article={a}
                  query={query}
                  matchId={query.trim() ? 1 + i : undefined}
                />
              ))}
            </div>
          )}

          {/* Standard cards */}
          {standardVisible.length > 0 && (
            <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5 sm:pt-1">
              <AnimatePresence mode="popLayout">
                {standardVisible.map((a, idx) => (
                  <StandardCard
                    key={(a.url || a.title) + idx}
                    article={a}
                    query={query}
                    matchId={query.trim() ? 3 + idx : undefined}
                    delay={(idx % STANDARD_PAGE) * 0.03}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}

          {hasMore && (
            <div className="pt-4 flex justify-center">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setExtraPages((p) => p + 1)}
                className="px-5 py-2.5 rounded-full text-sm font-medium border transition-colors"
                style={{
                  borderColor: "rgb(var(--neon-cyan) / 0.4)",
                  background: "rgb(var(--neon-cyan) / 0.08)",
                  color: "rgb(var(--neon-cyan))"
                }}
              >
                Show more · {allStandard.length - standardVisible.length} remaining
              </motion.button>
            </div>
          )}
          {!hasMore && filtered.length > 3 + STANDARD_PAGE && (
            <div className="pt-4 text-center text-xs font-mono text-ink-dim">
              — end of feed —
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── CARD VARIANTS ─────────────────────────────────────────────

function CategoryBadge({ category }: { category: CatKey }) {
  const color = categoryColor(category);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide border"
      style={{
        color,
        borderColor: color,
        background: categoryColor(category, 0.08)
      }}
    >
      <span aria-hidden>{categoryIcon(category)}</span>
      {categoryLabel(category)}
    </span>
  );
}

function FeaturedCard({
  article,
  query,
  matchId
}: {
  article: Article;
  query: string;
  matchId?: number;
}) {
  const [imgError, setImgError] = useState(false);
  const hasUrl = !!article.imageUrl;
  const onImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget.naturalWidth === 0) setImgError(true);
  };

  return (
    <motion.div
      layout
      data-match-id={matchId}
      role="button"
      tabIndex={0}
      onClick={() => openArticle(article)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openArticle(article); }}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`card group grid gap-0 overflow-hidden hover:-translate-y-0.5 cursor-pointer select-none md:grid-cols-2`}
    >
      {(
        <div className="relative aspect-[16/10] md:aspect-auto md:h-full md:min-h-[240px] overflow-hidden">
          <NoImage />
          {hasUrl && !imgError && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
 referrerPolicy="no-referrer"
              src={article.imageUrl!}
              alt=""
              loading="lazy"
              onError={() => setImgError(true)}
              onLoad={onImgLoad}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
          )}
        </div>
      )}
      <div className="p-5 sm:p-8 flex flex-col">
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <CategoryBadge category={article.topic ?? article.category} />
          {article.source && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-dim">
              {article.source}
            </span>
          )}
        </div>
        <h3 className="font-display text-xl sm:text-2xl font-semibold leading-snug text-ink group-hover:text-neon-cyan transition-colors">
          <Highlight text={article.title || article.aiSummary.slice(0, 90)} query={query} />
        </h3>
        <p className="mt-2.5 sm:mt-3 text-sm text-ink-muted leading-relaxed line-clamp-3 sm:line-clamp-4 flex-1">
          <Highlight text={article.aiSummary} query={query} />
        </p>
        <div className="mt-4 pt-3 sm:mt-5 sm:pt-4 border-t border-bg-border flex items-center justify-between text-xs text-ink-dim">
          <span className="font-mono">{relativeTime(article.publishedAt || article.timestamp)}</span>
          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {article.url && (
              <a href={googleSearchHref(article.title, article.source)} target="_blank" rel="noopener noreferrer"
                 className="px-2 py-1 rounded text-[10px] hover:text-neon-cyan transition-colors"
                 style={{ border: "1px solid rgb(var(--bg-border))" }} title="Search on Google">
                🔍 Google
              </a>
            )}
            {article.url && (
              <a href={article.url} target="_blank" rel="noopener noreferrer"
                 className="px-2 py-1 rounded text-[10px] hover:text-ink transition-colors"
                 style={{ border: "1px solid rgb(var(--bg-border))" }} title="Try original">
                ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function MediumCard({
  article,
  query,
  matchId
}: {
  article: Article;
  query: string;
  matchId?: number;
}) {
  const [imgError, setImgError] = useState(false);
  const hasUrl = !!article.imageUrl;
  const onImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget.naturalWidth === 0) setImgError(true);
  };

  return (
    <motion.div
      layout
      data-match-id={matchId}
      role="button"
      tabIndex={0}
      onClick={() => openArticle(article)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openArticle(article); }}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="card group flex flex-row gap-3 p-3 md:gap-0 md:p-0 overflow-hidden hover:-translate-y-0.5 cursor-pointer select-none"
    >
      {(
        <div className="relative w-[104px] min-h-[92px] shrink-0 self-stretch overflow-hidden rounded-xl md:w-44 md:rounded-none">
          <NoImage />
          {hasUrl && !imgError && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
 referrerPolicy="no-referrer"
              src={article.imageUrl!}
              alt=""
              loading="lazy"
              onError={() => setImgError(true)}
              onLoad={onImgLoad}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
          )}
        </div>
      )}
      <div className="min-w-0 flex-1 flex flex-col md:p-5">
        <div className="flex items-center gap-2 flex-wrap mb-1.5 md:mb-2">
          <CategoryBadge category={article.topic ?? article.category} />
        </div>
        <h3 className="font-display text-[15px] sm:text-base font-semibold leading-snug text-ink group-hover:text-neon-cyan transition-colors line-clamp-3">
          <Highlight text={article.title || article.aiSummary.slice(0, 90)} query={query} />
        </h3>
        <p className="max-md:hidden mt-2 text-sm text-ink-muted leading-relaxed line-clamp-2 flex-1">
          <Highlight text={article.aiSummary} query={query} />
        </p>
        <div className="mt-auto pt-2 md:mt-3 flex items-center justify-between text-[11px] font-mono text-ink-dim">
          <span>{relativeTime(article.publishedAt || article.timestamp)}</span>
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {article.url && (
              <a href={googleSearchHref(article.title, article.source)} target="_blank" rel="noopener noreferrer"
                 className="px-1.5 py-0.5 rounded text-[9px] hover:text-neon-cyan transition-colors"
                 style={{ border: "1px solid rgb(var(--bg-border))" }} title="Search on Google">
                🔍
              </a>
            )}
            {article.url && (
              <a href={article.url} target="_blank" rel="noopener noreferrer"
                 className="px-1.5 py-0.5 rounded text-[9px] hover:text-ink transition-colors"
                 style={{ border: "1px solid rgb(var(--bg-border))" }} title="Original">
                ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function StandardCard({
  article,
  query,
  matchId,
  delay
}: {
  article: Article;
  query: string;
  matchId?: number;
  delay: number;
}) {
  const [imgError, setImgError] = useState(false);
  const onImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget.naturalWidth === 0) setImgError(true);
  };

  return (
    <motion.div
      layout
      data-match-id={matchId}
      role="button"
      tabIndex={0}
      onClick={() => openArticle(article)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openArticle(article); }}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.5, delay: Math.min(delay, 0.12), ease: [0.22, 1, 0.36, 1] }}
      className="card p-3 sm:p-5 group hover:-translate-y-0.5 flex flex-row gap-3 sm:flex-col sm:gap-0 cursor-pointer select-none"
    >
      {(
        <div className="relative w-[104px] min-h-[92px] shrink-0 self-stretch overflow-hidden rounded-xl sm:w-auto sm:min-h-0 sm:self-auto sm:aspect-video sm:-m-5 sm:mb-4 sm:rounded-none sm:rounded-t-[14px]">
          <NoImage />
          {article.imageUrl && !imgError && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
 referrerPolicy="no-referrer"
              src={article.imageUrl}
              alt=""
              loading="lazy"
              onError={() => setImgError(true)}
              onLoad={onImgLoad}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-2 mb-1.5 sm:mb-2.5 flex-wrap">
        <CategoryBadge category={article.topic ?? article.category} />
      </div>
      <h3 className="font-display text-[15px] sm:text-base font-semibold leading-snug text-ink group-hover:text-neon-cyan transition-colors line-clamp-3">
        <Highlight text={article.title || article.aiSummary.slice(0, 90)} query={query} />
      </h3>
      <p className="max-sm:hidden mt-2 text-sm text-ink-muted leading-relaxed line-clamp-3 flex-1">
        <Highlight text={article.aiSummary} query={query} />
      </p>
      <div className="mt-auto pt-2 sm:mt-3 sm:pt-3 sm:border-t border-bg-border flex items-center justify-between text-[11px] font-mono text-ink-dim">
        <span>{relativeTime(article.publishedAt || article.timestamp)}</span>
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {article.url && (
            <a href={googleSearchHref(article.title, article.source)} target="_blank" rel="noopener noreferrer"
               className="px-1.5 py-0.5 rounded text-[9px] hover:text-neon-cyan transition-colors"
               style={{ border: "1px solid rgb(var(--bg-border))" }} title="Search on Google">
              🔍
            </a>
          )}
          {article.url && (
            <a href={article.url} target="_blank" rel="noopener noreferrer"
               className="px-1.5 py-0.5 rounded text-[9px] hover:text-ink transition-colors"
               style={{ border: "1px solid rgb(var(--bg-border))" }} title="Original">
              ↗
            </a>
          )}
        </div>
      </div>
      </div>
    </motion.div>
  );
}

function EmptyState({ query }: { query: string }) {
  const suggestions = ["Asteroid", "Jupiter", "Gujarat", "ISS", "Moon"];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="card p-12 text-center"
    >
      <motion.div
        className="relative w-20 h-20 mx-auto mb-5 text-neon-cyan/70"
        animate={{ y: [0, -6, 0], rotate: [-3, 3, -3] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="55" r="14" fill="currentColor" opacity="0.85" />
          <rect x="38" y="48" width="24" height="14" rx="2" fill="rgb(var(--bg-deep))" />
          <line x1="20" y1="40" x2="38" y2="50" stroke="currentColor" strokeWidth="2" />
          <line x1="80" y1="40" x2="62" y2="50" stroke="currentColor" strokeWidth="2" />
          <rect x="14" y="36" width="10" height="8" rx="1.5" fill="currentColor" />
          <rect x="76" y="36" width="10" height="8" rx="1.5" fill="currentColor" />
        </svg>
      </motion.div>
      <h3 className="font-display text-xl font-semibold text-ink mb-2">No signals found</h3>
      <p className="text-ink-muted max-w-md mx-auto text-sm leading-relaxed">
        {query.trim() ? (
          <>
            Nothing matches{" "}
            <span className="font-mono text-neon-cyan">&ldquo;{query}&rdquo;</span>. Try a broader term.
          </>
        ) : (
          <>The feed is quiet right now — check back after the next refresh.</>
        )}
      </p>
      {query.trim() && (
        <div className="mt-5 flex flex-wrap gap-2 justify-center">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => {
                history.replaceState(null, "", `#q=${encodeURIComponent(s)}`);
                window.dispatchEvent(new CustomEvent("orion:search", { detail: s }));
              }}
              className="chip hover:border-neon-cyan/50 hover:text-neon-cyan transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
