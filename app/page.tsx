import type { Metadata } from "next";
import { fetchDigest } from "@/lib/digest";
import { upcomingEvents } from "@/lib/events";

export const metadata: Metadata = {
  title: "Orion Space Digest — Live Astronomy News for Gujarat & Ahmedabad",
  description:
    "Tonight's sky from Ahmedabad, live NASA news, full moon & new moon dates, asteroid alerts, ISS crew updates and stargazing events for Gujarat. Updated every few minutes.",
  alternates: { canonical: "https://orion-space-digest.vercel.app" },
  openGraph: {
    title: "Orion Space Digest — Live Astronomy News for Gujarat & Ahmedabad",
    description: "Tonight's sky from Ahmedabad, NASA APOD, asteroid alerts & stargazing events. Updated every few minutes by Invincible Project Orion.",
    url: "https://orion-space-digest.vercel.app",
  },
};
import Starfield from "@/components/Starfield";
import DaytimeSky from "@/components/DaytimeSky";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ApodSection from "@/components/ApodSection";
import UpcomingEvents from "@/components/UpcomingEvents";
import { LiveNewsProvider, LiveTopStories, LiveLatestNews, NewStoriesPill } from "@/components/LiveNews";
import Footer from "@/components/Footer";
import { SkyCalendarProvider } from "@/components/SkyCalendar";

export const revalidate = 60;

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
            Couldn&apos;t load the latest news. Please try again in a minute.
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
    <SkyCalendarProvider>
    <LiveNewsProvider
      initial={{
        generatedAt: data.generatedAt,
        lastSuccessAt: data.lastSuccessAt,
        lastAttemptAt: data.lastAttemptAt,
        articles: data.all,
        topStories: data.topStories,
        health: data.health,
      }}
    >
    <NewStoriesPill />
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
      <LiveTopStories />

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
        <LiveLatestNews fallback={data.all} />
      </section>

      <Footer lastUpdated={data.lastUpdated} count={data.all.length} />
    </main>
    </LiveNewsProvider>
    </SkyCalendarProvider>
  );
}
