import { fetchDigest } from "../lib/digest";
import { runIngest } from "../lib/ingest";

(async () => {
  const r = await runIngest({ force: true });
  console.log("INGEST:", { ok: r.ok, ms: r.ms, fetched: r.fetched, new: r.newItems, total: r.total });
  const d = await fetchDigest();
  console.log("\nPUBLISHED:", d.all.length, "| Top stories:", d.topStories.length, "| APOD:", d.apod?.title);
  console.log("\nTOP STORIES");
  d.topStories.forEach((a) => console.log(` ${a.editorialScore} [${a.topic}] ${a.title.slice(0, 80)} (${a.source})`));
  console.log("\nLATEST (first 15)");
  d.all.slice(0, 15).forEach((a) => console.log(` ${a.editorialScore} [${a.topic}] ${a.publishedAt.slice(0, 16)} ${a.title.slice(0, 75)}`));
})();
