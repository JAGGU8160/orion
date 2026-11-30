import type { Metadata } from "next";
import { fetchDigest } from "@/lib/sheets";
import { upcomingEvents } from "@/lib/events";

export const metadata: Metadata = {
  title: "Orion Space Digest — Live Astronomy News for Gujarat & Ahmedabad",
  description:
    "Tonight's sky from Ahmedabad, live NASA news, full moon & new moon dates, asteroid alerts, ISS crew updates and stargazing events for Gujarat. Updated every 6 hours.",
  alternates: { canonical: "https://orion-space-digest.vercel.app" },
  openGraph: {
    title: "Orion Space Digest — Live Astronomy News for Gujarat & Ahmedabad",
    description: "Tonight's sky from Ahmedabad, NASA APOD, asteroid alerts & stargazing events. Updated every 6 hours by Invincible Project Orion.",
    url: "https://orion-space-digest.vercel.app",
  },
};
import Starfield from "@/components/Starfield";
import DaytimeSky from "@/components/DaytimeSky";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import TopStories from "@/components/TopStories";
import ApodSection from "@/components/ApodSection";
import UpcomingEvents from "@/components/UpcomingEvents";
import LatestNews from "@/components/LatestNews";
import Footer from "@/components/Footer";

export const revalidate = 300;

export default async function Home() {
  let data;
  try {
    data = await fetchDigest();
  } catch (e) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8">
        <div className="card p-8 max-w-md text-center">
          <h1 className="font-display text-2xl mb-3">Sky is cloudy ☁️</h1>
          <p className="text-ink-muted text-sm">
            Couldn&apos;t load the digest from Google Sheets. Make sure the sheet is shared as
            &ldquo;Anyone with the link can view.&rdquo;
          </p>
          <p className="text-xs text-ink-dim mt-4 font-mono">
            {e instanceof Error ? e.message : "Unknown error"}
          </p>
        </div>
      </main>
    );
  }

  const events = upcomingEvents(new Date(), 8);

  return (
    <main className="relative min-h-screen overflow-hidden">
      <Starfield />
      <DaytimeSky />
      <Navbar />

      {/* 1: Hero. Daily overview and Sky Tonight, equal columns */}
      <section id="top">
        <HeroSection
          storyCount={data.all.filter((a) => a.category !== "APOD" && a.category !== "Asteroid").length}
          moon={data.moon}
          observationQuality={data.observationQuality}
          visiblePlanets={data.visiblePlanets}
          viewingTime={data.viewingTime}
          nextEvent={events[0] || null}
        />
      </section>

      {/* 2: Top stories (never padded: shows only what qualifies) */}
      {data.topStories.length > 0 && (
        <section id="stories" className="section-stripe">
          <TopStories stories={data.topStories} />
        </section>
      )}

      {/* 3: NASA Astronomy Picture of the Day */}
      {data.apod && (
        <section id="apod" className="py-10 md:py-14">
          <ApodSection apod={data.apod} />
        </section>
      )}

      {/* 4: Upcoming celestial events */}
      <section id="events" className="section-stripe py-10 md:py-14">
        <UpcomingEvents events={events} />
      </section>

      {/* 5: Latest astronomy news */}
      <section id="feed" className="py-10 md:py-14">
        <LatestNews articles={data.all} />
      </section>

      <Footer lastUpdated={data.lastUpdated} count={data.all.length} />
    </main>
  );
}
