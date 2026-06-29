import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzleNode, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";
import * as schema from "../../drizzle/schema";

// Both drivers expose the same Drizzle query API; we use node-postgres' type as
// the canonical surface so call sites typecheck identically regardless of driver.
type AppDB = NodePgDatabase<typeof schema>;

let _db: AppDB | null = null;

function isNeonUrl(url: string): boolean {
  return /neon\.tech|neon\.build|pooler\.|\.neon\./i.test(url);
}

function getDb(): AppDB {
  if (_db) return _db;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env (Neon Postgres) before making DB calls."
    );
  }
  if (isNeonUrl(url)) {
    // Production / preview: Neon serverless HTTP driver (edge-friendly).
    const sql = neon(url);
    _db = drizzleNeon({ client: sql, schema }) as unknown as AppDB;
  } else {
    // Local dev / demo: standard node-postgres against a real Postgres server.
    const pool = new Pool({ connectionString: url, max: 5 });
    _db = drizzleNode({ client: pool, schema });
  }
  return _db;
}

// Proxy so call sites can keep `import { db }` ergonomics while we lazy-init.
export const db = new Proxy({} as AppDB, {
  get(_target, prop) {
    const real = getDb() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];
    return typeof value === "function" ? (value as Function).bind(real) : value;
  },
});

export type DB = AppDB;
export * from "../../drizzle/schema";
