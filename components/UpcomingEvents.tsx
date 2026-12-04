import type { CelestialEvent } from "@/lib/events";
import { EVENT_KIND as KIND, eventIcon } from "@/lib/event-kinds";
import { OpenCalendarButton } from "./SkyCalendar";

function when(e: CelestialEvent): { date: string; time: string; away: string } {
  const d = new Date(e.date);
  const date = d.toLocaleDateString("en-IN", {
    weekday: e.precision === "day" ? undefined : "short",
    day: "numeric",
    month: "short",
    year: e.precision === "day" ? "numeric" : undefined,
    timeZone: e.precision === "day" ? "UTC" : "Asia/Kolkata",
  });
  const time =
    e.precision === "minute"
      ? d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }) + " IST"
      : e.precision === "night"
      ? "Peak night"
      : "";
  const days = Math.ceil((d.getTime() - Date.now()) / 86_400_000);
  const away =
    days <= 0 ? "Today" : days === 1 ? "Tomorrow" : days < 60 ? `In ${days} days` : `In ${Math.round(days / 30)} months`;
  return { date, time, away };
}

export default function UpcomingEvents({ events }: { events: CelestialEvent[] }) {
  if (events.length === 0) return null;
  return (
    <div className="container mx-auto px-5 max-w-6xl">
      <div className="flex items-center gap-3 mb-2">
        <span className="section-title">Upcoming Celestial Events</span>
        <span className="h-px flex-1 bg-gradient-to-r from-neon-cyan/40 to-transparent" />
        <OpenCalendarButton
          mode="events"
          className="shrink-0 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold border transition-colors hover:bg-neon-cyan/10"
        >
          <span aria-hidden>📅</span> Open calendar
        </OpenCalendarButton>
      </div>
      <p className="text-sm text-ink-muted mb-6 max-w-2xl">
        Moon phases and seasons are computed from astronomical formulas. Eclipses are checked against NASA. Times are in IST.
      </p>

      <ul className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-5 px-5 sm:mx-0 sm:px-0 pb-2 sm:pb-0">
        {events.slice(0, 4).map((e) => {
          const k = KIND[e.kind];
          const t = when(e);
          const color = `rgb(var(${k.token}))`;
          return (
            <li key={e.id} className="card p-5 flex flex-col min-w-[82%] sm:min-w-0 snap-start">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border"
                  style={{ color, borderColor: color, background: `rgb(var(${k.token}) / 0.08)` }}
                >
                  <span aria-hidden>{eventIcon(e)}</span>
                  {k.label}
                </span>
                <span className="text-[11px] font-mono text-ink-muted">{t.away}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-ink">{e.title}</h3>
              <div className="mt-1 text-sm font-medium text-ink tabular-nums">
                {t.date}
                {t.time ? <span className="text-ink-muted font-normal"> · {t.time}</span> : null}
              </div>
              <p className="mt-3 text-sm text-ink-muted leading-relaxed">{e.summary}</p>
              <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                <span className="font-semibold text-ink">Where: </span>
                {e.visibility}
              </p>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed flex-1">
                <span className="font-semibold text-ink">Tip: </span>
                {e.tip}
              </p>
              <div className="mt-4 pt-3 border-t border-bg-border text-[11px] font-mono text-ink-muted">
                {e.sourceUrl ? (
                  <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                    Source: {e.source}
                  </a>
                ) : (
                  <>Source: {e.source}</>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
