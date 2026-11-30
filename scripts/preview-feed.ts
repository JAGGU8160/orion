import { fetchDigest } from "../lib/sheets";
import { fetchLive } from "../lib/live";
import { evaluate } from "../lib/editorial";

(async () => {
  const live = await fetchLive();
  const rejected: Record<string, number> = {};
  for (const a of live) { const v = evaluate(a); if (!v.ok) rejected[v.reason.split(":").slice(0,2).join(":")] = (rejected[v.reason.split(":").slice(0,2).join(":")] || 0) + 1; }
  console.log("LIVE inputs:", live.length, "rejected by reason:", rejected);
  const d = await fetchDigest();
  console.log("\nPUBLISHED:", d.all.length, "| Top stories:", d.topStories.length, "| APOD:", d.apod?.title);
  console.log("\nTOP STORIES");
  d.topStories.forEach((a) => console.log(` ${a.editorialScore} [${a.topic}] ${a.title.slice(0, 80)} (${a.source})`));
  console.log("\nLATEST (first 15)");
  d.all.slice(0, 15).forEach((a) => console.log(` ${a.editorialScore} [${a.topic}] ${a.publishedAt.slice(0,10)} ${a.title.slice(0, 75)}`));
  const bad = d.all.filter((a) => /launch|rocket|falcon|starship|raises|funding|partnership|contract|budget/i.test(a.title));
  console.log("\nLEAK CHECK (launch/industry words in published titles):", bad.length, bad.map((a) => a.title));
})();
