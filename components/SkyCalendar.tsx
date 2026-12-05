"use client";

import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { eventsInRange, upcomingEvents, type CelestialEvent } from "@/lib/events";
import { EVENT_KIND, eventIcon } from "@/lib/event-kinds";
import { computeMoonPhase, type MoonPhase } from "@/lib/insights";
import { moonElongation } from "@/lib/astro-math";
import { gazingForDate, type GazingInfo } from "@/lib/moon-gazing";
import MoonDisc from "./MoonDisc";

type Mode = "events" | "moon";

const IST = 19_800_000; // UTC+5:30 in ms
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const KEY_PHASES = [
  { name: "New Moon", emoji: "🌑" },
  { name: "First Quarter", emoji: "🌓" },
  { name: "Full Moon", emoji: "🌕" },
  { name: "Last Quarter", emoji: "🌗" },
];
const PHASE_TOKEN = ["--neon-violet", "--neon-cyan", "--neon-amber", "--neon-pink"];
const PHASE_SHORT = ["New", "1st Qtr", "Full", "3rd Qtr"];

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const istKey = (t: number) => new Date(t + IST).toISOString().slice(0, 10);
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const istTime = (d: Date) =>
  d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }) + " IST";
const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const clock = (d: Date) =>
  d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).replace(" ", " ");
const istHour = (d: Date) => new Date(d.getTime() + IST).getUTCHours();

/** "Today morning", "Tomorrow evening", "Tonight", or the weekday, relative to today in IST. */
function windowLabel(start: Date): string {
  const days = Math.round((Date.parse(istKey(start.getTime())) - Date.parse(istKey(Date.now()))) / 86_400_000);
  const h = istHour(start);
  const period = h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night";
  if (days === 0 && period === "night") return "Tonight";
  const day = days === 0 ? "Today" : days === 1 ? "Tomorrow" : days === -1 ? "Yesterday" : start.toLocaleDateString("en-GB", { weekday: "long", timeZone: "Asia/Kolkata" });
  return `${day} ${period}`;
}

/** "23 Dec · 5:23 AM – 6:42 AM", or with both dates when the window crosses midnight. */
function windowText(start: Date, end: Date): string {
  const sameDay = istKey(start.getTime()) === istKey(end.getTime());
  return sameDay
    ? `${shortDate(start)} · ${clock(start)} – ${clock(end)}`
    : `${shortDate(start)} · ${clock(start)} – ${shortDate(end)} · ${clock(end)}`;
}

interface KeyPhase { index: number; name: string; emoji: string; at: Date }
interface MoonDay { day: number; moon: MoonPhase; key?: KeyPhase }

/** The instant a quarter phase (0 new, 1 first quarter, 2 full, 3 last quarter) is reached within [t0, t1]. */
function findCrossing(t0: number, t1: number, q: number): Date {
  const quadrant = (t: number) => Math.floor(moonElongation(new Date(t)) / 90) % 4;
  let lo = t0, hi = t1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (quadrant(mid) === q) hi = mid; else lo = mid;
  }
  return new Date(hi);
}

function monthMoonDays(y: number, m: number): MoonDay[] {
  const out: MoonDay[] = [];
  for (let d = 1; d <= daysIn(y, m); d++) {
    const start = Date.UTC(y, m, d) - IST; // IST midnight
    const end = start + 86_400_000;
    const moon = computeMoonPhase(new Date(start + 43_200_000)); // noon IST
    const q0 = Math.floor(moonElongation(new Date(start)) / 90) % 4;
    const q1 = Math.floor(moonElongation(new Date(end - 1)) / 90) % 4;
    let key: KeyPhase | undefined;
    if (q0 !== q1) key = { index: q1, ...KEY_PHASES[q1], at: findCrossing(start, end, q1) };
    out.push({ day: d, moon, key });
  }
  return out;
}

const STAGE_BG =
  "radial-gradient(1.2px 1.2px at 12% 22%, rgba(255,255,255,.85) 50%, transparent 52%)," +
  "radial-gradient(1px 1px at 78% 14%, rgba(255,255,255,.7) 50%, transparent 52%)," +
  "radial-gradient(1.4px 1.4px at 90% 62%, rgba(255,255,255,.8) 50%, transparent 52%)," +
  "radial-gradient(1px 1px at 30% 82%, rgba(255,255,255,.6) 50%, transparent 52%)," +
  "radial-gradient(1px 1px at 58% 40%, rgba(255,255,255,.5) 50%, transparent 52%)," +
  "radial-gradient(1px 1px at 6% 70%, rgba(255,255,255,.6) 50%, transparent 52%)," +
  "radial-gradient(120% 90% at 20% 0%, #14224d 0%, #0a1030 55%, #050816 100%)";

function shortTitle(e: CelestialEvent): string {
  if (e.kind === "meteor") return e.title.replace(" meteor shower peak", "");
  if (e.kind === "eclipse") return e.title.replace(" solar eclipse", " eclipse").replace(/ \(.*\)/, "");
  return e.title.replace(/ \(.*\)/, "");
}

// ─── Context ───────────────────────────────────────────────────────────────

const Ctx = createContext<{ open: (mode?: Mode) => void }>({ open: () => {} });
export const useSkyCalendar = () => useContext(Ctx);

export function SkyCalendarProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ open: boolean; mode: Mode }>({ open: false, mode: "events" });
  const open = useCallback((mode: Mode = "events") => setState({ open: true, mode }), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const ctx = useMemo(() => ({ open }), [open]);
  return (
    <Ctx.Provider value={ctx}>
      {children}
      <AnimatePresence>
        {state.open && <CalendarModal initialMode={state.mode} onClose={close} />}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

/** Small client button usable from server components. */
export function OpenCalendarButton({ mode = "events", children, className = "" }: { mode?: Mode; children: React.ReactNode; className?: string }) {
  const { open } = useSkyCalendar();
  return (
    <button type="button" onClick={() => open(mode)} className={className}>
      {children}
    </button>
  );
}

// ─── Modal ─────────────────────────────────────────────────────────────────

function CalendarModal({ initialMode, onClose }: { initialMode: Mode; onClose: () => void }) {
  const todayKey = istKey(Date.now());
  const [ty, tm] = todayKey.split("-").map(Number);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [ym, setYm] = useState({ y: ty, m: tm - 1 });
  const [dir, setDir] = useState(1);
  const [selected, setSelected] = useState(todayKey);
  const [southern, setSouthern] = useState(false);
  const [playing, setPlaying] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const { y, m } = ym;
  const total = daysIn(y, m);
  const firstWeekday = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const rows = Math.ceil((firstWeekday + total) / 7);

  const moonDays = useMemo(() => monthMoonDays(y, m), [y, m]);
  const events = useMemo(
    () => eventsInRange(new Date(Date.UTC(y, m, 1) - IST - 86_400_000), new Date(Date.UTC(y, m + 1, 1) - IST + 86_400_000)),
    [y, m]
  );
  const eventDay = (e: CelestialEvent) => (e.precision === "day" ? e.date.slice(0, 10) : istKey(Date.parse(e.date)));
  const eventsByDay = useMemo(() => {
    const map = new Map<string, CelestialEvent[]>();
    for (const e of events) {
      const k = e.precision === "day" ? e.date.slice(0, 10) : istKey(Date.parse(e.date));
      (map.get(k) ?? map.set(k, []).get(k)!).push(e);
    }
    return map;
  }, [events]);

  const [sy, sm, sd] = selected.split("-").map(Number);
  const selDay = sy === y && sm - 1 === m ? sd : 1;
  const selKey = keyOf(y, m, selDay);

  const go = (delta: number) => {
    setPlaying(false);
    setDir(delta);
    const d = new Date(Date.UTC(y, m + delta, 1));
    setYm({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };
  const goToday = () => {
    setPlaying(false);
    setDir(ty * 12 + tm - 1 > y * 12 + m ? 1 : -1);
    setYm({ y: ty, m: tm - 1 });
    setSelected(todayKey);
  };
  // Jump to any date, in whichever month it falls (used by the "Coming up" list)
  const pickDate = (key: string) => {
    const [ky, km] = key.split("-").map(Number);
    setPlaying(false);
    setDir(ky * 12 + km - 1 >= y * 12 + m ? 1 : -1);
    setYm({ y: ky, m: km - 1 });
    setSelected(key);
  };
  const pick = (d: number) => {
    setPlaying(false);
    setSelected(keyOf(y, m, d));
  };

  // "Animate month": step through the month one day at a time
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setSelected((cur) => {
        const [cy, cm, cd] = cur.split("-").map(Number);
        if (cd >= daysIn(cy, cm - 1)) {
          setPlaying(false);
          return cur;
        }
        return keyOf(cy, cm - 1, cd + 1);
      });
    }, 450);
    return () => clearInterval(id);
  }, [playing]);

  const togglePlay = () => {
    if (!playing && selDay >= total) setSelected(keyOf(y, m, 1));
    else if (!playing) setSelected(selKey);
    setPlaying((p) => !p);
  };

  const selMoon = moonDays[selDay - 1];
  const selEvents = eventsByDay.get(selKey) ?? [];
  const monthEvents = events.filter((e) => eventDay(e).startsWith(`${y}-${pad(m + 1)}`));
  const keyPhases = moonDays.filter((d) => d.key);
  // The next few events from today, whatever month is on screen
  const upcoming = useMemo(() => upcomingEvents(new Date(), 7), []);
  const onTodayMonth = y === ty && m === tm - 1;
  const gazing = useMemo(
    () => (mode === "moon" ? gazingForDate(y, m, selDay, selMoon.moon.illumination) : null),
    [mode, y, m, selDay, selMoon.moon.illumination]
  );

  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[80] flex items-stretch sm:items-center justify-center sm:p-4 lg:p-6 backdrop-blur-md"
      style={{ background: "rgb(2 6 23 / 0.72)" }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Sky calendar"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col w-full sm:max-w-[1100px] max-h-full overflow-y-auto lg:overflow-hidden lg:h-[min(740px,calc(100dvh-48px))] sm:rounded-2xl border shadow-2xl"
        style={{
          background:
            "radial-gradient(700px 260px at 85% -10%, rgb(var(--neon-violet) / 0.10), transparent 70%), radial-gradient(600px 240px at 0% 0%, rgb(var(--neon-cyan) / 0.07), transparent 70%), rgb(var(--bg-card))",
          borderColor: "rgb(var(--bg-border2))",
        }}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center gap-3 px-4 sm:px-6 py-2.5 border-b" style={{ borderColor: "rgb(var(--bg-border))" }}>
          <h2 className="hidden sm:block font-display text-lg font-semibold text-ink mr-auto">Sky calendar</h2>

          <div role="tablist" aria-label="Calendar view" className="inline-flex rounded-full border p-0.5 mr-auto sm:mr-0" style={{ borderColor: "rgb(var(--bg-border2))" }}>
            {(["events", "moon"] as const).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={mode === k}
                onClick={() => { setMode(k); setPlaying(false); }}
                className="px-4 py-1.5 rounded-full text-sm font-semibold transition-colors"
                style={mode === k ? { background: "rgb(var(--neon-cyan))", color: "#fff" } : { color: "rgb(var(--ink-muted))" }}
              >
                {k === "events" ? "Events" : "Moon phases"}
              </button>
            ))}
          </div>

          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close calendar"
            className="w-9 h-9 rounded-full flex items-center justify-center border text-ink transition-colors hover:bg-bg-border/50"
            style={{ borderColor: "rgb(var(--bg-border2))" }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="lg:flex-1 lg:min-h-0 grid lg:grid-cols-[minmax(0,1fr)_400px]">
          {/* Month grid */}
          <div className="flex flex-col min-h-0 min-w-0 p-4 lg:p-5">
            <div className="shrink-0 flex items-center gap-2 mb-2">
              <button onClick={() => go(-1)} aria-label="Previous month" className="w-9 h-9 rounded-full border text-ink text-lg leading-none transition-colors hover:bg-bg-border/50" style={{ borderColor: "rgb(var(--bg-border2))" }}>‹</button>
              <div className="font-display text-xl font-semibold text-ink min-w-[10.5rem] text-center">
                {MONTHS[m]} {y}
              </div>
              <button onClick={() => go(1)} aria-label="Next month" className="w-9 h-9 rounded-full border text-ink text-lg leading-none transition-colors hover:bg-bg-border/50" style={{ borderColor: "rgb(var(--bg-border2))" }}>›</button>
              <button onClick={goToday} className="ml-auto text-sm font-semibold px-3.5 py-1.5 rounded-full border transition-colors hover:bg-bg-border/50" style={{ borderColor: "rgb(var(--neon-cyan) / 0.5)", color: "rgb(var(--neon-cyan))" }}>
                Today
              </button>
            </div>

            <div className="shrink-0 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
              {WEEKDAYS.map((w) => <div key={w} className="py-0.5">{w}</div>)}
            </div>

            <div className="lg:flex-1 lg:min-h-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${y}-${m}`}
                  initial={{ opacity: 0, x: dir * 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -dir * 28 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="grid grid-cols-7 gap-1.5 lg:h-full"
                  style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
                >
                  {cells.map((d, i) => {
                    if (d === null) return <div key={`b${i}`} />;
                    const k = keyOf(y, m, d);
                    const isToday = k === todayKey;
                    const isSel = k === selKey;
                    const md = moonDays[d - 1];
                    const evs = eventsByDay.get(k) ?? [];
                    const tone = md.key ? `var(${PHASE_TOKEN[md.key.index]})` : null;
                    return (
                      <button
                        key={d}
                        onClick={() => pick(d)}
                        aria-label={`${d} ${MONTHS[m]} ${y}`}
                        aria-pressed={isSel}
                        className="group relative flex flex-col items-stretch rounded-xl border px-1.5 pt-1 pb-1 min-h-[68px] lg:min-h-0 text-ink transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                        style={{
                          borderColor: mode === "moon" && tone ? `rgb(${tone} / 0.55)` : "rgb(var(--bg-border))",
                          background: mode === "moon" && tone ? `rgb(${tone} / 0.07)` : "rgb(var(--bg-deep) / 0.45)",
                        }}
                      >
                        {isSel && (
                          <motion.span
                            layoutId="cal-selected"
                            aria-hidden
                            className="absolute inset-0 rounded-xl pointer-events-none"
                            style={{ boxShadow: "0 0 0 2px rgb(var(--neon-cyan)), 0 6px 18px -6px rgb(var(--neon-cyan) / 0.55)", background: "rgb(var(--neon-cyan) / 0.10)" }}
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          />
                        )}
                        <span className="relative flex items-start justify-between leading-none">
                          <span
                            className={`text-[13px] tabular-nums ${isToday ? "inline-flex items-center justify-center min-w-[22px] h-[22px] -mt-0.5 -ml-0.5 rounded-full font-bold" : "font-semibold"}`}
                            style={isToday ? { background: "rgb(var(--neon-cyan))", color: "#fff" } : undefined}
                          >
                            {d}
                          </span>
                          {mode === "moon" && md.key && tone && (
                            <>
                              <span className="sm:hidden w-2 h-2 rounded-full mt-0.5" style={{ background: `rgb(${tone})` }} aria-hidden />
                              <span
                                className="hidden sm:inline rounded-full px-1.5 py-[2px] text-[9px] font-bold uppercase tracking-wide whitespace-nowrap"
                                style={{ color: `rgb(${tone})`, background: `rgb(${tone} / 0.14)` }}
                              >
                                {PHASE_SHORT[md.key.index]}
                              </span>
                            </>
                          )}
                        </span>

                        {mode === "moon" ? (
                          <>
                            <span className="relative flex-1 min-h-[26px] flex items-center justify-center py-0.5">
                              <MoonDisc
                                illumination={md.moon.illumination}
                                waxing={md.moon.waxing}
                                elongation={md.moon.elongation}
                                southern={southern}
                                px={96}
                                className="h-full max-h-[44px] transition-transform duration-300 group-hover:scale-110"
                                label={`${md.moon.name}, ${md.moon.illumination}% lit`}
                              />
                            </span>
                            <span className="relative text-center text-[12px] font-semibold tabular-nums text-ink leading-none">
                              {md.moon.illumination}%
                            </span>
                          </>
                        ) : (
                          <span className="relative mt-1 flex-1 min-h-0 flex flex-col gap-0.5 items-stretch overflow-hidden">
                            {evs.slice(0, 3).map((e) => {
                              const kind = EVENT_KIND[e.kind];
                              return (
                                <span
                                  key={e.id}
                                  className="rounded px-1 py-0.5 text-[10px] leading-tight font-semibold text-left"
                                  style={{ color: `rgb(var(${kind.token}))`, background: `rgb(var(${kind.token}) / 0.13)` }}
                                >
                                  <span className="sm:hidden" aria-hidden>●</span>
                                  <span className="hidden sm:inline">{eventIcon(e)} {shortTitle(e)}</span>
                                </span>
                              );
                            })}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="shrink-0 mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
              {mode === "moon" ? (
                <>
                  {["New Moon", "First Quarter", "Full Moon", "Last Quarter"].map((n, i) => (
                    <span key={n} className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ background: `rgb(var(${PHASE_TOKEN[i]}))` }} />
                      {n}
                    </span>
                  ))}
                  <span className="ml-auto">Phase at 12:00 IST</span>
                </>
              ) : (
                <span>Times in IST. Moon phases and seasons are computed; meteor showers follow the IMO calendar; eclipses are from NASA tables, listed to the end of 2030.</span>
              )}
            </div>
          </div>

          {/* Detail panel */}
          <aside className="min-h-0 min-w-0 p-4 lg:p-5 border-t lg:border-t-0 lg:border-l" style={{ borderColor: "rgb(var(--bg-border))" }}>
            {mode === "moon" && gazing ? (
              <MoonDetail
                y={y} m={m} day={selDay} selKey={selKey} data={selMoon} southern={southern} setSouthern={setSouthern}
                total={total} playing={playing} togglePlay={togglePlay} onSlide={pick}
                keyPhases={keyPhases} onPickDay={pick} gazing={gazing}
              />
            ) : (
              <EventsDetail
                y={y} m={m} day={selDay} events={selEvents} monthEvents={monthEvents} eventDay={eventDay} onPickDay={pick}
                upcoming={upcoming} showUpcoming={onTodayMonth} isToday={selKey === todayKey} onPickDate={pickDate}
              />
            )}
          </aside>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Moon detail ───────────────────────────────────────────────────────────

function MoonDetail({
  y, m, day, selKey, data, southern, setSouthern, total, playing, togglePlay, onSlide, keyPhases, onPickDay, gazing,
}: {
  y: number; m: number; day: number; selKey: string; data: MoonDay; southern: boolean; setSouthern: (v: boolean) => void;
  total: number; playing: boolean; togglePlay: () => void; onSlide: (d: number) => void;
  keyPhases: MoonDay[]; onPickDay: (d: number) => void; gazing: GazingInfo;
}) {
  const { moon, key } = data;
  const label = key ? key.name : moon.name;
  const w = gazing.window;
  const soft = "rgba(186,200,235,.85)";

  return (
    <div className="flex flex-col gap-2.5 lg:h-full lg:min-h-0">
      {/* Moon stage */}
      <div
        className="shrink-0 relative overflow-hidden rounded-2xl border flex items-center gap-4 p-3 lg:p-3.5"
        style={{ background: STAGE_BG, borderColor: "rgb(var(--bg-border2))" }}
      >
        <MoonDisc
          illumination={moon.illumination}
          waxing={moon.waxing}
          elongation={moon.elongation}
          southern={southern}
          px={512}
          className="w-[132px] lg:w-[clamp(100px,16.5vh,150px)] shrink-0"
          label={`${label}, ${moon.illumination}% illuminated`}
        />
        <motion.div key={selKey} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: soft }}>
            {day} {MONTHS[m]} {y}
          </div>
          <div className="mt-0.5 font-display text-[22px] leading-tight font-semibold text-white">{label}</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-white tabular-nums leading-none">{moon.illumination}%</span>
            <span className="text-xs" style={{ color: soft }}>illuminated</span>
          </div>
          <div className="mt-1 text-xs tabular-nums" style={{ color: soft }}>
            {moon.age} days old · {moon.waxing ? "waxing" : "waning"}
          </div>
          {key && (
            <div className="mt-1 text-xs font-medium text-white/90">
              {key.emoji} {key.name} at {istTime(key.at)}
            </div>
          )}
        </motion.div>
      </div>

      {/* Best Moon Gazing Time */}
      <section
        aria-label="Best Moon Gazing Time"
        className="shrink-0 rounded-2xl border p-3"
        style={{ borderColor: "rgb(var(--bg-border))", background: "rgb(var(--bg-deep) / 0.6)" }}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-ink">Best Moon Gazing Time</h3>
          <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium text-ink-muted" style={{ borderColor: "rgb(var(--bg-border2))" }}>
            <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor" aria-hidden><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 119.5 9 2.5 2.5 0 0112 11.5z" /></svg>
            Ahmedabad
          </span>
        </div>

        <motion.div key={selKey} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Tile label="Moonrise" value={gazing.rise ? clock(gazing.rise) : "None"} sub={gazing.rise ? undefined : "this date"} />
            <Tile label="Moonset" value={gazing.set ? clock(gazing.set) : "None"} sub={gazing.set ? undefined : "this date"} />
            <Tile label="Illumination" value={`${moon.illumination}%`} />
          </div>

          <div className="mt-2 rounded-xl px-3 py-2" style={{ background: "rgb(var(--neon-cyan) / 0.09)" }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "rgb(var(--neon-cyan))" }}>
                Recommended viewing time
              </span>
              {w && (
                <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ color: "rgb(var(--neon-cyan))", background: "rgb(var(--neon-cyan) / 0.14)" }}>
                  {windowLabel(w.start)}
                </span>
              )}
            </div>
            {w ? (
              <div className="mt-0.5 font-display text-[17px] font-semibold text-ink tabular-nums leading-snug">
                {windowText(w.start, w.end)}
              </div>
            ) : (
              <div className="mt-0.5 text-sm text-ink-muted leading-snug">No good viewing time on this date</div>
            )}
          </div>
        </motion.div>
      </section>

      {/* Day slider, animation, hemisphere */}
      <div className="shrink-0">
        <div className="flex items-center justify-between text-xs text-ink-muted mb-1">
          <label htmlFor="moon-day" className="font-semibold uppercase tracking-wider text-[10px]">Day of month</label>
          <span className="tabular-nums">{day} / {total}</span>
        </div>
        <input
          id="moon-day" type="range" min={1} max={total} value={day}
          onChange={(e) => onSlide(Number(e.target.value))}
          className="w-full h-1.5 accent-[rgb(var(--neon-cyan))]"
        />
        <div className="mt-2 flex gap-2">
          <button
            onClick={togglePlay}
            className="flex-1 rounded-full px-4 py-1.5 text-sm font-semibold border transition-colors hover:bg-neon-cyan/15"
            style={{ color: "rgb(var(--neon-cyan))", borderColor: "rgb(var(--neon-cyan) / 0.5)", background: "rgb(var(--neon-cyan) / 0.08)" }}
          >
            {playing ? "❚❚ Pause" : "▶ Animate month"}
          </button>
          <div role="group" aria-label="Hemisphere" className="inline-flex rounded-full border p-0.5 text-xs font-semibold" style={{ borderColor: "rgb(var(--bg-border2))" }}>
            {[false, true].map((s) => (
              <button
                key={String(s)}
                aria-pressed={southern === s}
                onClick={() => setSouthern(s)}
                className="px-3 rounded-full transition-colors"
                style={southern === s ? { background: "rgb(var(--ink))", color: "rgb(var(--bg-card))" } : { color: "rgb(var(--ink-muted))" }}
              >
                {s ? "South" : "North"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main phases */}
      <div className="shrink-0 grid grid-cols-2 gap-x-2 gap-y-0">
        {keyPhases.map((p) => (
          <button
            key={p.day}
            onClick={() => onPickDay(p.day)}
            title={`${p.key!.name}, ${p.day} ${MONTHS[m]}, ${istTime(p.key!.at)}`}
            className="flex items-center gap-1.5 text-left rounded-md px-1 py-[3px] text-[11px] leading-tight transition-colors hover:bg-bg-border/50"
          >
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: `rgb(var(${PHASE_TOKEN[p.key!.index]}))` }} />
            <span className="font-semibold text-ink truncate">{p.key!.name}</span>
            <span className="ml-auto text-ink-muted tabular-nums shrink-0">{p.day} {MONTHS[m].slice(0, 3)} {istTime(p.key!.at).replace(" IST", "")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border px-2.5 py-1" style={{ borderColor: "rgb(var(--bg-border))", background: "rgb(var(--bg-card))" }}>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">{label}</div>
      <div className="text-[15px] font-semibold text-ink tabular-nums leading-tight">{value}</div>
      {sub && <div className="text-[10px] text-ink-muted leading-none">{sub}</div>}
    </div>
  );
}

// ─── Events detail ─────────────────────────────────────────────────────────

function EventsDetail({
  y, m, day, events, monthEvents, eventDay, onPickDay, upcoming, showUpcoming, isToday, onPickDate,
}: {
  y: number; m: number; day: number; events: CelestialEvent[]; monthEvents: CelestialEvent[];
  eventDay: (e: CelestialEvent) => string; onPickDay: (d: number) => void;
  upcoming: CelestialEvent[]; showUpcoming: boolean; isToday: boolean; onPickDate: (key: string) => void;
}) {
  const dayOf = (e: CelestialEvent) => Number(eventDay(e).slice(8, 10));
  // Nothing today: lead with the next event instead of an empty panel
  const nextUp = events.length === 0 && isToday ? upcoming[0] : undefined;
  if (nextUp) events = [nextUp];
  // A lunar eclipse always shares its day with a full moon: show the rarer event first
  else events = [...events].sort((a, b) => Number(b.kind === "eclipse") - Number(a.kind === "eclipse"));
  const list = showUpcoming ? upcoming.filter((e) => e.id !== nextUp?.id) : monthEvents;
  const dateOf = (e: CelestialEvent) => { const k = eventDay(e); return `${Number(k.slice(8, 10))} ${MONTHS[Number(k.slice(5, 7)) - 1].slice(0, 3)}${Number(k.slice(0, 4)) !== y ? ` ${k.slice(0, 4)}` : ""}`; };
  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0 lg:overflow-y-auto">
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
        {nextUp ? `Next up · ${dateOf(nextUp)}` : `${day} ${MONTHS[m]} ${y}`}
      </div>

      {events.length > 0 ? (
        <ul className="space-y-2.5">
          {events.slice(0, 2).map((e) => {
            const kind = EVENT_KIND[e.kind];
            const color = `rgb(var(${kind.token}))`;
            const when =
              e.precision === "minute" ? istTime(new Date(e.date)) : e.precision === "night" ? "Peak night (can shift by a day)" : "Date verified; time depends on location";
            return (
              <li key={e.id} className="rounded-xl border p-3.5" style={{ borderColor: "rgb(var(--bg-border))", background: "rgb(var(--bg-deep) / 0.5)" }}>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border"
                  style={{ color, borderColor: color, background: `rgb(var(${kind.token}) / 0.08)` }}
                >
                  <span aria-hidden>{eventIcon(e)}</span>{kind.label}
                </span>
                <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-ink">{e.title}</h3>
                <div className="text-sm text-ink-muted tabular-nums">{when}</div>
                <p className="mt-1.5 text-[13px] text-ink-muted leading-relaxed line-clamp-3">{e.summary}</p>
                <p className="mt-1.5 text-[13px] text-ink-muted leading-relaxed line-clamp-2"><span className="font-semibold text-ink">Where: </span>{e.visibility}</p>
                <p className="mt-1.5 text-[13px] text-ink-muted leading-relaxed line-clamp-3"><span className="font-semibold text-ink">Tip: </span>{e.tip}</p>
                <div className="mt-1.5 text-[11px] font-mono text-ink-muted">
                  {e.sourceUrl ? (
                    <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">Source: {e.source}</a>
                  ) : (
                    <>Source: {e.source}</>
                  )}
                </div>
              </li>
            );
          })}
          {events.length > 2 && <li className="text-xs text-ink-muted">+{events.length - 2} more on this day</li>}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">No listed events on this day. Pick a marked day, or choose from this month below.</p>
      )}

      <div className="pt-3 border-t min-h-0" style={{ borderColor: "rgb(var(--bg-border))" }}>
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted mb-1.5">{showUpcoming ? "Coming up" : "This month"}</div>
        {list.length === 0 ? (
          <p className="text-sm text-ink-muted">Nothing listed this month.</p>
        ) : (
          <ul className="space-y-0.5">
            {list.slice(0, 7).map((e) => (
              <li key={e.id}>
                <button onClick={() => (showUpcoming ? onPickDate(eventDay(e)) : onPickDay(dayOf(e)))} className="w-full flex items-center gap-2 text-sm text-left text-ink rounded-lg px-1.5 py-1 transition-colors hover:bg-bg-border/50">
                  <span aria-hidden>{eventIcon(e)}</span>
                  <span className="font-medium truncate">{shortTitle(e)}</span>
                  <span className="ml-auto text-ink-muted tabular-nums shrink-0">{dateOf(e)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
