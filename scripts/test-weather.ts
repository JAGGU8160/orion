import { parseOpenMeteo, describeWeather, adjustQuality, OPEN_METEO_URL } from "../lib/weather";

let fail = 0;
const check = (name: string, ok: boolean) => { console.log((ok ? "PASS  " : "FAIL  ") + name); if (!ok) fail++; };

// A real response shape (Ahmedabad, 18:00 IST), trimmed to four hours: one day, three night
const sample = {
  current: { time: "2026-12-05T18:00", temperature_2m: 29.4, relative_humidity_2m: 29, cloud_cover: 10, visibility: 14680, weather_code: 0, wind_speed_10m: 8.8, is_day: 0 },
  hourly: { time: ["17:00", "18:00", "19:00", "20:00"], cloud_cover: [100, 20, 40, 60], is_day: [1, 0, 0, 0] },
};
const w = parseOpenMeteo(sample)!;
check("parses the current block", w !== null && w.temperature === 29 && w.humidity === 29 && w.cloud === 10 && w.wind === 9 && !w.isDay);
check(`visibility in km (${w.visibilityKm})`, w.visibilityKm === 14.7);
check(`tonight's cloud averages dark hours only (${w.cloudTonight})`, w.cloudTonight === 40);
check(`label for code 0 at night (${w.icon} ${w.label})`, w.label === "Clear" && w.icon === "🌙");

check("no dark hours: falls back to current cloud", parseOpenMeteo({ current: sample.current, hourly: { cloud_cover: [90], is_day: [1] } })!.cloudTonight === 10);
check("missing hourly block is tolerated", parseOpenMeteo({ current: sample.current })!.cloudTonight === 10);
check("rejects junk", parseOpenMeteo(null) === null && parseOpenMeteo({}) === null && parseOpenMeteo({ current: { temperature_2m: "x" } }) === null);

check("WMO codes", describeWeather(3, true).label === "Overcast" && describeWeather(45, false).label === "Fog" && describeWeather(63, true).label === "Rain"
  && describeWeather(81, true).label === "Showers" && describeWeather(96, false).label === "Thunderstorm" && describeWeather(2, true).label === "Partly cloudy");
check("low visibility reads as haze, but never hides rain", describeWeather(0, true, 3).label === "Hazy" && describeWeather(61, true, 3).label === "Rain");

const base = { score: 9, reason: "Dark sky — excellent for faint objects" };
check("clear night keeps the score", adjustQuality(base, 5).score === 9 && adjustQuality(base, 5).reason.startsWith("Clear sky tonight"));
check("some cloud costs one point", adjustQuality(base, 30).score === 8);
check("mostly cloudy costs three", adjustQuality(base, 60).score === 6);
check("overcast caps at 2", adjustQuality(base, 95).score === 2 && adjustQuality({ score: 1, reason: "" }, 95).score === 1);
check("score never drops below 1", adjustQuality({ score: 3, reason: "" }, 60).score === 1);

check("request is for Ahmedabad and carries no key", /latitude=23\.0225&longitude=72\.5714/.test(OPEN_METEO_URL) && !/key|token/i.test(OPEN_METEO_URL));

console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
