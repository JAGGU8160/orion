import { NextResponse } from "next/server";
import { OPEN_METEO_URL, parseOpenMeteo } from "@/lib/weather";

// Current weather over Ahmedabad for the hero. Fetched on the server (fixed coordinates, nothing
// about the visitor is sent) and cached for ten minutes: Open-Meteo itself updates every 15.
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET() {
  try {
    const res = await fetch(OPEN_METEO_URL, { next: { revalidate: 600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Open-Meteo answered ${res.status}`);
    const weather = parseOpenMeteo(await res.json());
    if (!weather) throw new Error("Open-Meteo sent an unexpected response");
    return NextResponse.json(weather, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "unknown" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
