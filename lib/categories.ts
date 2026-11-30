import type { Category } from "./types";
import type { Topic } from "./editorial";

export type CatKey = Category | Topic;

// Per-category CSS variable tokens. Defined per-theme in globals.css.
const CAT_TOKEN: Record<CatKey, string> = {
  General: "--cat-discoveries",
  Asteroid: "--cat-asteroid",
  LocalSky: "--cat-sky",
  APOD: "--cat-apod",
  ISS: "--cat-iss",
  "Celestial Events": "--cat-sky",
  Discoveries: "--cat-discoveries",
  "Telescopes & Images": "--cat-apod",
  "Solar System": "--cat-asteroid",
  Observing: "--cat-iss",
};

const CAT_ICON: Record<CatKey, string> = {
  General: "🌌",
  Asteroid: "☄️",
  LocalSky: "🌙",
  APOD: "📸",
  ISS: "🛰",
  "Celestial Events": "🌙",
  Discoveries: "🌌",
  "Telescopes & Images": "🔭",
  "Solar System": "🪐",
  Observing: "👁",};

const CAT_LABEL: Record<CatKey, string> = {
  General: "Discovery",
  Asteroid: "Asteroid",
  LocalSky: "Sky Tonight",
  APOD: "APOD",
  ISS: "Mission",
  "Celestial Events": "Celestial Event",
  Discoveries: "Discovery",
  "Telescopes & Images": "Telescope",
  "Solar System": "Solar System",
  Observing: "Observing",};

export function categoryToken(cat: CatKey): string {
  return CAT_TOKEN[cat] || "--neon-cyan";
}

export function categoryColor(cat: CatKey, alpha = 1): string {
  return `rgb(var(${categoryToken(cat)}) / ${alpha})`;
}

export function categoryIcon(cat: CatKey): string {
  return CAT_ICON[cat] || "✦";
}

export function categoryLabel(cat: CatKey): string {
  return CAT_LABEL[cat] || cat;
}
