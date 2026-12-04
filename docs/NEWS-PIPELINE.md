# News pipeline

```
external cron (every 5 min) ──► GET /api/refresh  (Bearer CRON_SECRET)
                                   │ fetches 12 sources (retry x2, 8 s timeout each), dedupes by canonical URL,
                                   │ never drops/overwrites newer data, logs one JSON line per run
                                   ▼
                              Upstash Redis  (key orion:news:snapshot:v1, lock orion:news:ingest-lock)
                                   ▼
page `/` (ISR 60 s) + GET /api/news (CDN 45 s)  ──►  browser polls /api/news every 150 s,
                                                      on tab focus, and on the Refresh button
```

* Safety net: if the snapshot is older than 12 min when someone reads it, the read path runs one ingest itself (locked).
* Status badge: LIVE = last successful ingest < 15 min old and the last browser check worked; DELAYED = ingest older than 15 min;
  OFFLINE = the browser could not reach the server; UPDATING = a check is running.
* Times are stored as UTC ISO strings, sorted by publication time and shown in IST.
* NASA NeoWs / APOD / ISS are throttled to once an hour (failing ones back off 10 min).

## One-time setup
1. Upstash: create a free Redis database (region close to Mumbai) and copy the REST URL and token.
2. Vercel env vars (Production): `CRON_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `NASA_API_KEY`. Redeploy.
3. cron-job.org (free): new job, URL `https://orion-space-digest.vercel.app/api/refresh`, every 5 minutes,
   Advanced > Headers: `Authorization: Bearer <CRON_SECRET>`. Timeout 30 s.
4. Check: `curl -H "Authorization: Bearer <CRON_SECRET>" https://orion-space-digest.vercel.app/api/refresh` returns `{"ok":true,...}`.

Vercel Hobby cannot run crons more often than daily, which is why the trigger is external. Logs: Vercel > Logs, search `ingest_done`.
