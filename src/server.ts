import { serve } from "@hono/node-server";
import app from "./app.js";
import { env } from "./config/env.js";
import { closeDb } from "./db/client.js";
import { closeRateLimiter } from "./middleware/rate-limit.js";

const server = serve(
  {
    fetch: app.fetch,
    port: env.PORT,
    hostname: "0.0.0.0"
  },
  (info) => {
    console.info(
      JSON.stringify({
        level: "info",
        message: "INKARIER Backend is running.",
        host: info.address,
        port: info.port,
        environment: env.NODE_ENV
      })
    );
  }
);

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(JSON.stringify({ level: "info", message: "Shutting down server", signal }));
  server.close();
  await Promise.allSettled([closeRateLimiter(), closeDb()]);
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
