import path from "node:path";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closeDb, db } from "./client.js";
import { env } from "../config/env.js";

const migrationsFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "migrations"
);

export async function runMigrations(): Promise<void> {
  await migrate(db, { migrationsFolder });
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    console.info(
      JSON.stringify({
        level: "info",
        message: "Running database migrations.",
        database: env.DATABASE_URL.replace(/\/\/[^@]+@/, "//***@")
      })
    );
    await runMigrations();
    console.info(JSON.stringify({ level: "info", message: "Migrations completed." }));
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        message: "Migration failed.",
        error: error instanceof Error ? error.message : "unknown"
      })
    );
    process.exitCode = 1;
  } finally {
    await closeDb();
  }
}
