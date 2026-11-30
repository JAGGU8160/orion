"use client";

export default function Footer({ lastUpdated = "", count = 0 }: { lastUpdated?: string; count?: number }) {
  const updated = lastUpdated
    ? new Date(lastUpdated).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: false })
    : "";

  return (
    <footer className="relative z-10 mt-16 pt-12 pb-10 border-t border-bg-border">
      <div className="container mx-auto px-5 max-w-6xl">
        <div className="grid md:grid-cols-3 gap-8 mb-8">
          <div>
            <div className="font-display text-xl font-semibold neon-text">Orion Invincible</div>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed max-w-xs">
              An NGO bringing astronomy down to Gujarat — moon-gazing nights, school
              stargazing sessions, and a sky everyone can see.
            </p>
          </div>

          <div>
            <div className="section-title mb-3">Data sources</div>
            <ul className="space-y-1.5 text-sm text-ink-muted">
              <li>NASA · ESO · NOIRLab · NASA APOD</li>
              <li>EarthSky · Sky &amp; Telescope · Universe Today · Phys.org</li>
              <li>Moon, seasons and meteor calendar: computed</li>
            </ul>
          </div>

          <div>
            <div className="section-title mb-3">Pipeline</div>
            <ul className="space-y-1.5 text-sm text-ink-muted">
              <li>{count} articles in this feed</li>
              <li>Excludes launches, business and industry news</li>
              <li><a href="/astro-music" className="underline underline-offset-2 hover:text-ink">Astro Music for observing nights</a></li>
              {updated && <li className="font-mono text-xs text-ink-dim">Last: {updated} IST</li>}
            </ul>
          </div>
        </div>

        <div className="text-xs font-mono text-ink-dim text-center">
          22.2587°N · 71.1924°E · Gujarat
        </div>
      </div>
    </footer>
  );
}
