import type { CelestialEvent, EventKind } from "./events";

export const EVENT_KIND: Record<EventKind, { label: string; icon: string; token: string }> = {
  moon: { label: "Moon", icon: "🌕", token: "--cat-apod" },
  meteor: { label: "Meteor shower", icon: "☄️", token: "--cat-asteroid" },
  season: { label: "Season", icon: "☀️", token: "--cat-iss" },
  eclipse: { label: "Eclipse", icon: "🌘", token: "--cat-discoveries" },
};

/** Icon for one event: the kind's icon, but a New Moon gets the dark disc. */
export function eventIcon(e: Pick<CelestialEvent, "kind" | "title">): string {
  if (e.kind === "moon" && e.title.startsWith("New")) return "🌑";
  return EVENT_KIND[e.kind].icon;
}
