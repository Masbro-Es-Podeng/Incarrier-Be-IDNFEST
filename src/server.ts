import { serve } from "@hono/node-server";
import app from "./app.js";
import { env } from "./config/env.js";

serve(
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
