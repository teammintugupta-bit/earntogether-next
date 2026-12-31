import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __earntogether_pool: mysql.Pool | undefined;
}

const useSSL = process.env.DATABASE_SSL === "true";

const pool =
  global.__earntogether_pool ??
  mysql.createPool({
    uri: process.env.DATABASE_URL,
    waitForConnections: true,
    connectionLimit: 10,
    // TiDB Cloud requires TLS. Set DATABASE_SSL=true in your env when
    // pointing at a TiDB Cloud cluster (not needed for local MySQL/MariaDB).
    ssl: useSSL ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  global.__earntogether_pool = pool;
}

export const db = drizzle(pool, { schema, mode: "default" });
