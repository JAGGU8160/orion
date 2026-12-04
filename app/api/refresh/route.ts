import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runIngest } from "@/lib/ingest";

// Real ingestion: fetch every source, merge, persist. Driven by an external cron (see docs/NEWS-PIPELINE.md).
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function authorised(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : req.headers.get("x-cron-secret") || "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured on the server" }, { status: 503 });
  }
  if (!authorised(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const force = req.nextUrl.searchParams.get("force") === "1";
    const r = await runIngest({ force });
    return NextResponse.json(
      {
        ok: r.ok, skipped: r.skipped ?? null, store: r.store, startedAt: r.startedAt, ms: r.ms,
        fetched: r.fetched, newItems: r.newItems, total: r.total,
        failing: Object.entries(r.sources).filter(([, s]) => !s.ok).map(([n, s]) => ({ source: n, error: s.error })),
      },
      { status: r.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "ingest failed" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

export const GET = handle;
export const POST = handle;
