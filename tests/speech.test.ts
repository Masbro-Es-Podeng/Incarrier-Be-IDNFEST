import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import { auth } from "../src/config/auth.js";
import * as routingState from "../src/services/routing-state.js";

const mockAuthSession = {
  user: {
    id: "00000000-0000-0000-0000-000000000001",
    email: "user@example.com",
    name: "Test User",
    emailVerified: true,
    role: "user"
  },
  session: {
    id: "sess-1",
    userId: "00000000-0000-0000-0000-000000000001",
    expiresAt: new Date(Date.now() + 60_000)
  }
} as unknown as Awaited<ReturnType<typeof auth.api.getSession>>;

afterEach(() => {
  vi.restoreAllMocks();
});

function stubAuthenticatedUser() {
  vi.spyOn(auth.api, "getSession").mockResolvedValue(mockAuthSession);
  vi.spyOn(routingState, "getRoutingState").mockResolvedValue({
    onboarding_done: true,
    has_default_target: true,
    has_active_session: false,
    next_route: "/beranda"
  } as unknown as Awaited<ReturnType<typeof routingState.getRoutingState>>);
}

describe("Speech Proxy Routes (/api/v1/speech/*)", () => {
  it("returns 401 when unauthenticated for both TTS and STT", async () => {
    vi.spyOn(auth.api, "getSession").mockResolvedValue(null);

    const ttsRes = await app.request("/api/v1/speech/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Halo", locale: "id-ID" })
    });
    expect(ttsRes.status).toBe(401);

    const form = new FormData();
    form.append("file", new Blob(["abc"], { type: "audio/webm" }), "a.webm");
    const sttRes = await app.request("/api/v1/speech/stt", {
      method: "POST",
      body: form
    });
    expect(sttRes.status).toBe(401);
  });

  it("validates TTS locale and proxies MP3 audio from AI service", async () => {
    stubAuthenticatedUser();
    process.env.AI_SERVICE_BASE_URL = "http://ai.internal";
    process.env.AI_SERVICE_API_KEY = "test-ai-key";

    const badRes = await app.request("/api/v1/speech/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Halo", locale: "fr-FR" })
    });
    expect(badRes.status).toBe(400);

    const fakeMp3 = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0xff, 0xfb]);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(fakeMp3, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "X-TTS-Provider": "edge",
          "X-TTS-Voice": "id-ID-GadisNeural"
        }
      })
    );

    const okRes = await app.request("/api/v1/speech/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Ceritakan pengalaman proyekmu.", locale: "id-ID", rate: 1.0 })
    });

    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("audio/mpeg");
    expect(okRes.headers.get("cache-control")).toBe("no-store");
    expect(new Uint8Array(await okRes.arrayBuffer())).toEqual(fakeMp3);
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it("validates STT file and proxies transcript from AI service", async () => {
    stubAuthenticatedUser();
    process.env.AI_SERVICE_BASE_URL = "http://ai.internal";
    process.env.AI_SERVICE_API_KEY = "test-ai-key";

    const emptyForm = new FormData();
    emptyForm.append("file", new Blob([], { type: "audio/webm" }), "empty.webm");
    const emptyRes = await app.request("/api/v1/speech/stt", {
      method: "POST",
      body: emptyForm
    });
    expect(emptyRes.status).toBe(400);

    const badMimeForm = new FormData();
    badMimeForm.append("file", new Blob(["hello"], { type: "text/plain" }), "note.txt");
    const badMimeRes = await app.request("/api/v1/speech/stt", {
      method: "POST",
      body: badMimeForm
    });
    expect(badMimeRes.status).toBe(400);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          transcript: "Saya memimpin proyek aplikasi kampus.",
          language: "id",
          provider: "groq",
          model: "whisper-large-v3-turbo",
          duration_seconds: 3.1,
          confidence: 0.92
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const okForm = new FormData();
    okForm.append("file", new Blob(["audio-bytes"], { type: "audio/webm" }), "answer.webm");
    okForm.append("locale", "id-ID");
    const okRes = await app.request("/api/v1/speech/stt", {
      method: "POST",
      body: okForm
    });
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as { data: { transcript: string; locale: string; provider: string } };
    expect(body.data.transcript).toBe("Saya memimpin proyek aplikasi kampus.");
    expect(body.data.locale).toBe("id-ID");
    expect(body.data.provider).toBe("groq");
  });
});
