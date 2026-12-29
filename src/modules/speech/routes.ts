import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";
import { jsonData, parseJsonBody, validateWithSchema } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireOnboardingComplete } from "../../middleware/guards.js";
import { rateLimit } from "../../middleware/rate-limit.js";
import {
  AiServiceError,
  mapBeLocaleToAiLanguage,
  synthesizeSpeechWithAi,
  transcribeSpeechWithAi
} from "../../services/ai-service.client.js";
import type { AppEnv } from "../../types/app.js";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const ttsRequestSchema = z.object({
  text: z.string().trim().min(1, "Teks tidak boleh kosong.").max(1500, "Teks terlalu panjang."),
  locale: z.enum(["id-ID", "en-US"]).default("id-ID"),
  rate: z.number().min(0.5).max(2.0).optional()
});

const sttLocaleSchema = z.enum(["id-ID", "en-US"]).default("id-ID");

function mapSpeechAiError(err: AiServiceError): AppError {
  if (err.code === "AI_SERVICE_NOT_CONFIGURED") {
    return new AppError("AI_SERVICE_NOT_CONFIGURED", 503, "Layanan AI belum dikonfigurasi pada server.", { retryable: false });
  }
  if (err.code === "AI_SERVICE_TIMEOUT") {
    return new AppError("AI_SERVICE_TIMEOUT", 504, "Waktu tunggu layanan suara AI habis.", { retryable: true });
  }
  if (err.code === "AI_SERVICE_UNREACHABLE") {
    return new AppError("AI_SERVICE_UNREACHABLE", 503, "Layanan suara AI sedang tidak dapat dihubungi.", { retryable: true });
  }
  if (err.code === "AI_SERVICE_INVALID_RESPONSE") {
    return new AppError("AI_SERVICE_INVALID_RESPONSE", 502, "Respons layanan suara AI tidak valid.", { retryable: false });
  }
  const status = err.statusCode === 413 ? 413 : err.statusCode === 422 ? 400 : err.statusCode === 503 ? 503 : 502;
  return new AppError("AI_SERVICE_HTTP_ERROR", status, err.message || "Layanan suara AI mengalami gangguan.", { retryable: err.retryable });
}

function isAllowedAudioMime(mime: string): boolean {
  const normalized = mime.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  return normalized.startsWith("audio/") || normalized === "video/webm";
}

export const speechRoutes = new Hono<AppEnv>();
speechRoutes.use("*", requireAuth, requireOnboardingComplete);

const ttsRateLimit = rateLimit({
  bucket: "speech_tts",
  limit: 60,
  windowMs: env.RATE_LIMIT_WINDOW_MS
});

const sttRateLimit = rateLimit({
  bucket: "speech_stt",
  limit: 30,
  windowMs: env.RATE_LIMIT_WINDOW_MS
});

speechRoutes.post("/tts", ttsRateLimit, async (c) => {
  const body = await parseJsonBody(c, ttsRequestSchema);
  const language = mapBeLocaleToAiLanguage(body.locale);

  try {
    const result = await synthesizeSpeechWithAi(
      {
        text: body.text,
        language,
        rate: body.rate
      },
      { requestId: c.get("requestId") }
    );

    return new Response(result.audio, {
      status: 200,
      headers: {
        "Content-Type": result.contentType || "audio/mpeg",
        "Cache-Control": "no-store",
        "X-Request-Id": c.get("requestId")
      }
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      throw mapSpeechAiError(err);
    }
    throw err;
  }
});

speechRoutes.post(
  "/stt",
  bodyLimit({ maxSize: MAX_AUDIO_BYTES }),
  sttRateLimit,
  async (c) => {
    let formData: FormData;
    try {
      formData = await c.req.formData();
    } catch {
      throw new AppError("VALIDATION_ERROR", 400, "Permintaan harus berupa multipart/form-data.");
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof Blob)) {
      throw new AppError("VALIDATION_ERROR", 400, "File audio wajib dikirim pada field 'file'.");
    }

    if (fileEntry.size === 0) {
      throw new AppError("VALIDATION_ERROR", 400, "File audio tidak boleh kosong.");
    }
    if (fileEntry.size > MAX_AUDIO_BYTES) {
      throw new AppError("PAYLOAD_TOO_LARGE", 413, "Ukuran audio melebihi batas 10 MB.");
    }

    const contentType = fileEntry.type || "audio/webm";
    if (!isAllowedAudioMime(contentType)) {
      throw new AppError("VALIDATION_ERROR", 400, "Format audio tidak didukung.");
    }

    const rawLocale = formData.get("locale");
    const locale = validateWithSchema(
      sttLocaleSchema,
      typeof rawLocale === "string" && rawLocale.trim() ? rawLocale.trim() : "id-ID"
    );
    const language = mapBeLocaleToAiLanguage(locale);
    const filename = fileEntry instanceof File && fileEntry.name ? fileEntry.name : "audio.webm";

    try {
      const result = await transcribeSpeechWithAi(
        {
          audio: fileEntry,
          filename,
          contentType,
          language
        },
        { requestId: c.get("requestId") }
      );

      return jsonData(c, {
        transcript: result.transcript,
        locale,
        provider: result.provider,
        model: result.model,
        duration_seconds: result.duration_seconds ?? null,
        confidence: result.confidence ?? null
      });
    } catch (err) {
      if (err instanceof AiServiceError) {
        throw mapSpeechAiError(err);
      }
      throw err;
    }
  }
);
