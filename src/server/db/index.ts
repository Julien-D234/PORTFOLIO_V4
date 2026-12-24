import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import pg from "pg";
import { requireEnv } from "../env";
import * as schema from "./schema";

type Db = ReturnType<typeof drizzle<typeof schema>>;
type AnyDb = Db | PgliteDatabase<typeof schema>;

declare global {
  var __portfolioDb: AnyDb | undefined;
  var __portfolioPool: pg.Pool | undefined;
}

export function getDb(): Db {
  if (!globalThis.__portfolioDb) {
    const max = Number.parseInt(process.env.DB_POOL_MAX ?? "10", 10);
    const pool = new pg.Pool({
      connectionString: requireEnv("DATABASE_URL"),
      max: Number.isFinite(max) && max > 0 ? max : 10,
    });
    // Sans écouteur, une coupure de la base ferait planter le processus.
    pool.on("error", (e) => console.error("Connexion Postgres perdue :", e.message));
    globalThis.__portfolioPool = pool;
    globalThis.__portfolioDb = drizzle(pool, { schema });
  }
  return globalThis.__portfolioDb as Db;
}

/** Vrai si la base répond dans le délai imparti (sonde de santé). */
export async function pingDb(timeoutMs = 3000): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      getDb().execute(sql`select 1`),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function setDbOverride(db: AnyDb | undefined): void {
  globalThis.__portfolioDb = db;
}

export async function closeDb(): Promise<void> {
  if (globalThis.__portfolioPool) {
    await globalThis.__portfolioPool.end();
    globalThis.__portfolioPool = undefined;
  }
  globalThis.__portfolioDb = undefined;
}
