import type {
  MoonPhase,
  SpacePulse,
  TrendingTopic,
  AsteroidInsight
} from "./insights";
import type { Topic } from "./editorial";

export type Category =
  | "LocalSky"
  | "Asteroid"
  | "APOD"
  | "ISS"
  | "General";

export interface Article {
  timestamp: string;
  type: string;
  source: string;
  title: string;
  aiSummary: string;
  tweet: string;
  localNote: string;
  category: Category;
  localRelevance: string;
  url: string;
  imageUrl: string;
  publishedAt: string;
  date?: string;
  excitementScore?: number;
  /** Editorial topic assigned by lib/editorial.ts */
  topic?: Topic;
  /** 0-100 editorial score (relevance, significance, rarity, visual, timeliness, reliability) */
  editorialScore?: number;
  /** Whether the story is about something upcoming or already happened */
  timing?: "upcoming" | "past";
  readingTime?: number;
}

export interface DigestBuckets {
  all: Article[];
  localSky: Article[];
  apod: Article | null;
  asteroids: Article[];
  iss: Article | null;
  generalNews: Article[];
  topStories: Article[];
  /** Newest story's publication time (UTC ISO) */
  lastUpdated: string;
  /** When the stored snapshot last changed (UTC ISO) */
  generatedAt: string;
  /** Last ingest in which most sources answered; null if never */
  lastSuccessAt: string | null;
  lastAttemptAt: string;
  health: { ok: number; total: number; failing: string[] };

  // Derived insights
  pulse: SpacePulse;
  moon: MoonPhase;
  observationQuality: { score: number; reason: string };
  /** Planets well placed in tonight's dark sky: peak altitude (deg) and when (IST) */
  visiblePlanets: { name: string; altitude: number; bestTime?: string }[];
  viewingTime: string | null;
  issCrewCount: number;
  trending: TrendingTopic[];
  asteroidInsights: AsteroidInsight[];
}
