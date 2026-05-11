import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

const hasDb = Boolean(databaseUrl);

if (!hasDb) {
  console.warn("⚠️ DATABASE_URL is not set. Operating in serverless demo fallback mode with local mock database.");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool = hasDb
  ? (globalForDb.__arenaNextJsPostgresqlPool ??
     new Pool({
       connectionString: databaseUrl,
     }))
  : null;

if (hasDb && process.env.NODE_ENV !== "production" && pool) {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

// Custom mock proxy for Drizzle queries when database is offline
const mockDb = {
  execute: async () => [{ career_os_ready: 1 }],
  insert: () => ({
    values: () => ({
      returning: async () => [{ id: 1 }],
    }),
  }),
  select: () => ({
    from: () => ({
      where: () => [],
    }),
  }),
};

export const db = pool ? drizzle(pool) : (mockDb as any);
