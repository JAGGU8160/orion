import { NextResponse } from "next/server";
import { fetchDigest } from "@/lib/digest";

// Lightweight payload for browser polling. Served from the stored snapshot; no source is fetched here
// unless the snapshot has gone stale (self-healing if the external cron stops).
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET() {
  try {
    const d = await fetchDigest();
    return NextResponse.json(
      {
        generatedAt: d.generatedAt,
        lastSuccessAt: d.lastSuccessAt,
        lastAttemptAt: d.lastAttemptAt,
        lastUpdated: d.lastUpdated,
        health: d.health,
        articles: d.all,
        topStories: d.topStories,
      },
      { headers: { "Cache-Control": "public, s-maxage=45, stale-while-revalidate=60" } }
    );
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "unknown" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
