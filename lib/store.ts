/**
 * Tiny persistent key/value store for the news snapshot.
 *
 * Vercel serverless functions have no durable disk, so production uses Upstash Redis over its REST API
 * (plain fetch, no dependency). Without Upstash credentials it falls back to a local file in development
 * and to process memory elsewhere, so the site still works, just without cross-instance persistence.
 */
import { promises as fs } from "node:fs";
import path from "node:path";

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const FILE = path.join(process.cwd(), ".data", "store.json");

export type StoreMode = "redis" | "file" | "memory";
export const storeMode: StoreMode = URL_ && TOKEN ? "redis" : process.env.VERCEL ? "memory" : "file";

const mem = new Map<string, { v: string; exp: number }>();

async function redis(cmd: (string | number)[]): Promise<unknown> {
  const res = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
  const j = (await res.json()) as { result?: unknown; error?: string };
  if (j.error) throw new Error(`Upstash: ${j.error}`);
  return j.result;
}

async function readFileStore(): Promise<Record<string, { v: string; exp: number }>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}
async function writeFileStore(data: Record<string, { v: string; exp: number }>) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(data), "utf8");
}

export async function storeGet(key: string): Promise<string | null> {
  if (storeMode === "redis") return ((await redis(["GET", key])) as string | null) ?? null;
  if (storeMode === "file") {
    const e = (await readFileStore())[key];
    return e && (!e.exp || e.exp > Date.now()) ? e.v : null;
  }
  const e = mem.get(key);
  return e && (!e.exp || e.exp > Date.now()) ? e.v : null;
}

export async function storeSet(key: string, value: string, ttlSec = 0): Promise<void> {
  if (storeMode === "redis") {
    await redis(ttlSec ? ["SET", key, value, "EX", ttlSec] : ["SET", key, value]);
    return;
  }
  const exp = ttlSec ? Date.now() + ttlSec * 1000 : 0;
  if (storeMode === "file") {
    const all = await readFileStore();
    all[key] = { v: value, exp };
    await writeFileStore(all);
    return;
  }
  mem.set(key, { v: value, exp });
}

/** Take a lock if nobody holds it. Returns true when acquired. The lock expires on its own after ttlSec. */
export async function storeLock(key: string, ttlSec: number): Promise<boolean> {
  if (storeMode === "redis") return (await redis(["SET", key, String(Date.now()), "NX", "EX", ttlSec])) === "OK";
  if (storeMode === "file") {
    const all = await readFileStore();
    const e = all[key];
    if (e && e.exp > Date.now()) return false;
    all[key] = { v: "1", exp: Date.now() + ttlSec * 1000 };
    await writeFileStore(all);
    return true;
  }
  const e = mem.get(key);
  if (e && e.exp > Date.now()) return false;
  mem.set(key, { v: "1", exp: Date.now() + ttlSec * 1000 });
  return true;
}

export async function storeUnlock(key: string): Promise<void> {
  if (storeMode === "redis") {
    await redis(["DEL", key]);
    return;
  }
  if (storeMode === "file") {
    const all = await readFileStore();
    delete all[key];
    await writeFileStore(all);
    return;
  }
  mem.delete(key);
}
