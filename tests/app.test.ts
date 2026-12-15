import { describe, expect, it } from "vitest";
import app from "../src/app.js";

describe("INKARIER Backend scaffold", () => {
  it("exposes liveness health check", async () => {
    const response = await app.request("/health/live");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("protects the current-user endpoint", async () => {
    const response = await app.request("/api/v1/me");

    expect(response.status).toBe(401);
  });

  it("accepts a local development user", async () => {
    const response = await app.request("/api/v1/me", {
      headers: {
        "X-Dev-User-Id": "local-user-001"
      }
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.id).toBe("local-user-001");
  });
});
