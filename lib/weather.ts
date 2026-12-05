// Live weather for the hero, from Open-Meteo (https://open-meteo.com, free, no key, CC BY 4.0).
// Everything here is pure, so it can be tested without the network; the fetch lives in
// app/api/weather/route.ts.

import { AHMEDABAD } from "./moon-gazing";

export const OPEN_METEO_URL =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${AHMEDABAD.lat}&longitude=${AHMEDABAD.lon}` +
  "&current=temperature_2m,relative_humidity_2m,cloud_cover,visibility,weather_code,wind_speed_10m,is_day" +
  "&hourly=cloud_cover,is_day&forecast_hours=18&timezone=Asia%2FKolkata";

export interface Weather {
  /** Local (IST) time of the observation, as Open-Meteo reports it */
  time: string;
  temperature: number; // °C
  humidity: number; // %
  cloud: number; // % of sky covered right now
  /** Mean cloud cover over the dark hours in the next 18 h; equals `cloud` if none are dark */
  cloudTonight: number;
  visibilityKm: number;
  wind: number; // km/h
  isDay: boolean;
  code: number; // WMO weather code
  label: string;
  icon: string;
}

/** WMO weather interpretation codes (the table Open-Meteo documents) to a short label. */
export function describeWeather(code: number, isDay: boolean, visibilityKm = 99): { label: string; icon: string } {
  if (code >= 95) return { label: "Thunderstorm", icon: "⛈" };
  if (code >= 85) return { label: "Snow showers", icon: "🌨" };
  if (code >= 80) return { label: "Showers", icon: "🌦" };
  if (code >= 71) return { label: "Snow", icon: "🌨" };
  if (code >= 61) return { label: "Rain", icon: "🌧" };
  if (code >= 51) return { label: "Drizzle", icon: "🌦" };
  if (code === 45 || code === 48) return { label: "Fog", icon: "🌫" };
  if (code === 3) return { label: "Overcast", icon: "☁" };
  // Codes 0-2 say nothing about haze, which is what usually spoils an Ahmedabad sky
  if (visibilityKm < 5) return { label: "Hazy", icon: "🌫" };
  if (code === 2) return { label: "Partly cloudy", icon: isDay ? "⛅" : "☁" };
  if (code === 1) return { label: "Mainly clear", icon: isDay ? "🌤" : "🌙" };
  return { label: "Clear", icon: isDay ? "☀" : "🌙" };
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Turn an Open-Meteo forecast response into what the hero needs; null if it is not usable. */
export function parseOpenMeteo(json: unknown): Weather | null {
  const j = json as { current?: Record<string, unknown>; hourly?: { cloud_cover?: unknown[]; is_day?: unknown[] } } | null;
  const c = j?.current;
  if (!c) return null;
  const temperature = num(c.temperature_2m);
  const cloud = num(c.cloud_cover);
  const code = num(c.weather_code);
  if (temperature === null || cloud === null || code === null) return null;

  const hc = j?.hourly?.cloud_cover ?? [];
  const hd = j?.hourly?.is_day ?? [];
  const dark: number[] = [];
  for (let i = 0; i < hc.length; i++) {
    const v = num(hc[i]);
    if (v !== null && hd[i] === 0) dark.push(v);
  }
  const cloudTonight = dark.length ? Math.round(dark.reduce((a, b) => a + b, 0) / dark.length) : Math.round(cloud);

  const isDay = c.is_day === 1;
  const visibilityKm = Math.round(((num(c.visibility) ?? 99_000) / 1000) * 10) / 10;
  return {
    time: typeof c.time === "string" ? c.time : "",
    temperature: Math.round(temperature),
    humidity: Math.round(num(c.relative_humidity_2m) ?? 0),
    cloud: Math.round(cloud),
    cloudTonight,
    visibilityKm,
    wind: Math.round(num(c.wind_speed_10m) ?? 0),
    isDay,
    code,
    ...describeWeather(code, isDay, visibilityKm),
  };
}

/**
 * Fold tonight's cloud cover into the Moon-based stargazing score (lib/insights.ts).
 * Moonlight only dims faint objects; cloud hides everything, so heavy cloud caps the score.
 */
export function adjustQuality(base: { score: number; reason: string }, cloudTonight: number): { score: number; reason: string } {
  const pct = `${Math.round(cloudTonight)}% cloud`;
  if (cloudTonight >= 80) return { score: Math.min(base.score, 2), reason: `Overcast tonight (${pct}) — little will be visible` };
  if (cloudTonight >= 50) return { score: Math.max(1, base.score - 3), reason: `Mostly cloudy tonight (${pct}) — watch for gaps` };
  if (cloudTonight >= 20) return { score: Math.max(1, base.score - 1), reason: `Some cloud tonight (${pct}) · ${base.reason}` };
  return { score: base.score, reason: `Clear sky tonight · ${base.reason}` };
}
