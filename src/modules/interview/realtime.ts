import { and, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import { interviewSessions, interviewTurns } from "../../db/schema/interview.js";
import { AppError } from "../../lib/errors.js";
import {
  AiServiceError,
  assessRealtimeWithAi,
  mapBeLocaleToAiLanguage
} from "../../services/ai-service.client.js";
import type { RealtimeAssessmentBodyInput } from "./schemas.js";

/**
 * Transient, provisional realtime feedback proxy (T-13).
 *
 * Security & correctness invariants:
 * - Verifies session ownership and active session/turn state (rejects finalized sessions & evaluated turns).
 * - Never writes to database (never alters canonical turn_evaluations, reports, or learning paths).
 * - Redacts official numeric scores from the realtime cue so unapproved STAR scores are never surfaced live.
 * - Never logs raw transcript or PII.
 */
export async function requestProvisionalRealtimeCue(params: {
  userId: string;
  sessionId: string;
  turnId: string;
  requestId: string;
  input: RealtimeAssessmentBodyInput;
}) {
  const [session] = await db
    .select()
    .from(interviewSessions)
    .where(
      and(eq(interviewSessions.id, params.sessionId), eq(interviewSessions.userId, params.userId))
    )
    .limit(1);

  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  if (session.status !== "in_progress" && session.status !== "created") {
    throw new AppError(
      "SESSION_NOT_ACTIVE",
      409,
      "Umpan balik langsung hanya tersedia saat sesi wawancara sedang berlangsung."
    );
  }

  const [turn] = await db
    .select()
    .from(interviewTurns)
    .where(
      and(eq(interviewTurns.id, params.turnId), eq(interviewTurns.sessionId, session.id))
    )
    .limit(1);

  if (!turn) {
    throw new AppError("TURN_NOT_FOUND", 404, "Interview turn was not found in this session.");
  }

  if (turn.status === "evaluated") {
    throw new AppError(
      "TURN_ALREADY_EVALUATED",
      409,
      "Pertanyaan ini sudah selesai dievaluasi."
    );
  }

  // Strictly enforce session interview locale (no silent fallback)
  const aiLanguage = mapBeLocaleToAiLanguage(session.locale);

  try {
    const aiRes = await assessRealtimeWithAi(
      {
        request_id: params.requestId,
        session_id: session.id,
        turn_id: turn.id,
        question_id: turn.id,
        question: turn.questionText,
        transcript: params.input.transcript,
        language: aiLanguage,
        target_role: session.targetRole,
        captured_at: new Date().toISOString(),
        // Forced provisional: never triggers final official scoring
        is_final: false,
        telemetry: params.input.telemetry ?? {
          source_modality: session.modality === "voice" ? "voice" : "text",
          transcript_edited: false
        },
        previous_turns: []
      },
      {
        requestId: params.requestId,
        idempotencyKey: `rt:${session.id}:${turn.id}:${params.input.sequence_number ?? params.requestId}`
      }
    );

    // Strip all official/numeric score fields from provisional browser cue.
    return {
      provisional: true as const,
      official_score_authority: false as const,
      label: "provisional_live_feedback" as const,
      session_id: session.id,
      turn_id: turn.id,
      sequence_number: params.input.sequence_number ?? null,
      locale: session.locale,
      assessment_status: aiRes.assessment_status,
      delivery_metrics: {
        word_count: aiRes.delivery_metrics.word_count,
        pacing_status: aiRes.delivery_metrics.pacing_status,
        filler_word_count: aiRes.delivery_metrics.filler_word_count,
        filler_ratio_percent: aiRes.delivery_metrics.filler_ratio_percent,
        star_coverage_ratio: aiRes.delivery_metrics.star_coverage_ratio
      },
      live_mistakes: aiRes.live_mistakes.map((m) => ({
        code: m.code,
        dimension: m.dimension,
        severity: m.severity,
        title: m.title,
        correction_instruction: m.correction_instruction
      })),
      suggested_probe: aiRes.suggested_probe
        ? {
            dimension: aiRes.suggested_probe.dimension,
            prompt: aiRes.suggested_probe.prompt
          }
        : null,
      disclaimer:
        aiLanguage === "en"
          ? "Provisional live feedback only — not an official evaluation score."
          : "Umpan balik sementara saat latihan — bukan skor evaluasi resmi."
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof AiServiceError) {
      throw new AppError(
        error.code === "AI_SERVICE_TIMEOUT"
          ? "REALTIME_ASSESSMENT_TIMEOUT"
          : "REALTIME_ASSESSMENT_UNAVAILABLE",
        error.code === "AI_SERVICE_TIMEOUT" ? 504 : 503,
        "Umpan balik langsung sedang tidak tersedia. Kamu tetap bisa melanjutkan wawancara dan menyimpan jawabanmu secara normal.",
        { retryable: true }
      );
    }
    throw new AppError(
      "REALTIME_ASSESSMENT_UNAVAILABLE",
      503,
      "Umpan balik langsung sedang tidak tersedia.",
      { retryable: true }
    );
  }
}
