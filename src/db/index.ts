import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

let pool: Pool | { end: () => Promise<void> };
let db: ReturnType<typeof drizzlePglite> | ReturnType<typeof drizzlePostgres>;
let pgliteClient: PGlite | undefined;

if (databaseUrl.startsWith("pglite://")) {
  const dataDir = databaseUrl.slice("pglite://".length) || "./.pglite";

  const globalForDb = globalThis as typeof globalThis & {
    __arenaPGlite?: PGlite;
  };

  const pglite = globalForDb.__arenaPGlite ?? new PGlite(dataDir);
  globalForDb.__arenaPGlite = pglite;
  pgliteClient = pglite;

  pool = {
    end: () => pglite.close(),
  };
  db = drizzlePglite(pglite);
} else {
  const globalForDb = globalThis as typeof globalThis & {
    __arenaNextJsPostgresqlPool?: Pool;
  };

  pool =
    globalForDb.__arenaNextJsPostgresqlPool ??
    new Pool({
      connectionString: databaseUrl,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__arenaNextJsPostgresqlPool = pool as Pool;
  }

  db = drizzlePostgres(pool as Pool);
}

export { pool, db, pgliteClient };
