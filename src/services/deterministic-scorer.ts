import type { DimensionResult, VerifiedEvidenceQuote } from "../db/schema/interview.js";
import { roundTo } from "../modules/riasec/scorer.js";
import type { AiEvidenceExtractionResponse } from "./ai-service.client.js";
import {
  CANONICAL_DIMENSIONS,
  type CanonicalDimension,
  type EvidenceVerificationResult
} from "./evidence-verifier.js";

export type RubricConfig = {
  version: string;
  weights: Record<string, number>;
  scoringEnabled: boolean;
  scoringRules?: {
    scale_min?: number;
    scale_max?: number;
    min_transcript_words?: number;
    min_sufficient_dimensions?: number;
    required_core_dimensions?: string[];
  };
};

export type DeterministicScoringOutput = {
  status: "SUFFICIENT" | "INSUFFICIENT_EVIDENCE";
  overall_score: number | null;
  dimension_results: Record<CanonicalDimension, DimensionResult>;
  sufficiency_reasons: string[];
  missing_aspects: string[];
  improvement_tips: string[];
  improved_example: string | null;
  feedback: Record<string, unknown>;
  evaluator_source: string;
};

const DEFAULT_WEIGHTS: Record<CanonicalDimension, number> = {
  SITUATION: 15,
  TASK: 15,
  ACTION: 25,
  RESULT: 20,
  RELEVANCE: 15,
  COMMUNICATION_CLARITY: 10
};

export function countTranscriptWords(transcript: string): number {
  return transcript
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

/**
 * Deterministic level (1..4) computed strictly from verified transcript quotes.
 * AI never sets the final score directly.
 */
function computeDimensionLevel(quotes: VerifiedEvidenceQuote[]): number {
  const totalChars = quotes.reduce((sum, q) => sum + q.quote.length, 0);
  const confidences = quotes
    .map((q) => q.confidence)
    .filter((c): c is number => typeof c === "number");
  const avgConf =
    confidences.length > 0
      ? confidences.reduce((sum, c) => sum + c, 0) / confidences.length
      : 0.75;

  if (quotes.length >= 2 && totalChars >= 60 && avgConf >= 0.8) return 4;
  if (totalChars >= 45 && avgConf >= 0.75) return 3;
  if (totalChars >= 20 && avgConf >= 0.55) return 2;
  return 1;
}

/**
 * Backend deterministic STAR scorer (Blueprint v3.1 section 9 & 10.3).
 * - NOT_MENTIONED is NEVER coerced to 0.
 * - INSUFFICIENT_EVIDENCE ALWAYS yields overall_score = null.
 * - If rubric.scoringEnabled is false (OD-09 pending), overall_score = null.
 */
export function scoreVerifiedEvidence(params: {
  transcript: string;
  verification: EvidenceVerificationResult;
  extraction: AiEvidenceExtractionResponse;
  rubric: RubricConfig;
}): DeterministicScoringOutput {
  const { transcript, verification, extraction, rubric } = params;
  const maxScore = rubric.scoringRules?.scale_max ?? 4;
  const minWords = rubric.scoringRules?.min_transcript_words ?? 15;
  const minSufficientDims = rubric.scoringRules?.min_sufficient_dimensions ?? 3;
  const requiredCoreDims = (rubric.scoringRules?.required_core_dimensions ?? [
    "ACTION"
  ]) as CanonicalDimension[];

  const wordCount = countTranscriptWords(transcript);
  const sufficiencyReasons: string[] = [];

  if (!rubric.scoringEnabled) {
    sufficiencyReasons.push("RUBRIC_SCORING_DISABLED_PENDING_APPROVAL");
  }
  if (wordCount < minWords) {
    sufficiencyReasons.push("TRANSCRIPT_TOO_SHORT");
  }
  if (extraction.extraction_status === "INSUFFICIENT_EVIDENCE") {
    sufficiencyReasons.push("AI_EXTRACTION_REPORTED_INSUFFICIENT");
  }
  if (verification.rejectedEvidence.length > 0) {
    sufficiencyReasons.push("UNVERIFIED_AI_QUOTES_REJECTED");
  }

  const dimensionResults = {} as Record<CanonicalDimension, DimensionResult>;
  let foundDimensionsCount = 0;

  for (const dim of CANONICAL_DIMENSIONS) {
    const weight = rubric.weights[dim] ?? DEFAULT_WEIGHTS[dim];
    const bucket = verification.byDimension[dim];

    if (bucket.status === "EVIDENCE_FOUND" && bucket.quotes.length > 0) {
      foundDimensionsCount += 1;
      dimensionResults[dim] = {
        level: rubric.scoringEnabled ? computeDimensionLevel(bucket.quotes) : null,
        evidence_status: "EVIDENCE_FOUND",
        weight,
        evidence_count: bucket.quotes.length,
        max_score: maxScore
      };
    } else {
      // NOT_MENTIONED, AMBIGUOUS, NOT_APPLICABLE => level is null (never forced to 0)
      dimensionResults[dim] = {
        level: null,
        evidence_status: bucket.status,
        weight,
        evidence_count: 0,
        max_score: maxScore
      };
    }
  }

  if (foundDimensionsCount < minSufficientDims) {
    sufficiencyReasons.push("INSUFFICIENT_VERIFIED_DIMENSIONS");
  }
  for (const reqDim of requiredCoreDims) {
    if (dimensionResults[reqDim]?.evidence_status !== "EVIDENCE_FOUND") {
      sufficiencyReasons.push(`MISSING_CORE_DIMENSION_${reqDim}`);
    }
  }

  const blockingReasons = sufficiencyReasons.filter(
    (r) => r !== "UNVERIFIED_AI_QUOTES_REJECTED"
  );
  const isSufficient = blockingReasons.length === 0;

  let overallScore: number | null = null;
  if (isSufficient) {
    let weightedAchieved = 0;
    let applicableWeight = 0;

    for (const dim of CANONICAL_DIMENSIONS) {
      const res = dimensionResults[dim];
      if (res.evidence_status === "NOT_APPLICABLE") continue;
      if (res.level !== null) {
        weightedAchieved += (res.level / res.max_score) * res.weight;
        applicableWeight += res.weight;
      } else {
        // Count missing/ambiguous applicable dimensions in denominator ONLY when overall is sufficient,
        // without assigning them a fake level=0 in dimension_results.
        applicableWeight += res.weight;
      }
    }

    overallScore =
      applicableWeight > 0 ? roundTo((weightedAchieved / applicableWeight) * 100, 2) : null;
  }

  const missingAspects = [...extraction.missing_aspects];
  for (const dim of CANONICAL_DIMENSIONS) {
    const res = dimensionResults[dim];
    if (res.evidence_status === "NOT_MENTIONED" || res.evidence_status === "AMBIGUOUS") {
      const label = dim.toLowerCase();
      if (!missingAspects.some((m) => m.toLowerCase().includes(label))) {
        missingAspects.push(`Bukti untuk aspek ${dim} belum ditemukan secara jelas pada transkrip.`);
      }
    }
  }

  const improvementTips =
    extraction.improvement_tips && extraction.improvement_tips.length > 0
      ? extraction.improvement_tips
      : extraction.feedback_draft
        ? [extraction.feedback_draft]
        : [
            "Tambahkan konteks singkat (Situation), peranmu (Task), langkah spesifik (Action), dan hasil/pembelajaran (Result)."
          ];

  return {
    status: isSufficient ? "SUFFICIENT" : "INSUFFICIENT_EVIDENCE",
    overall_score: isSufficient ? overallScore : null,
    dimension_results: dimensionResults,
    sufficiency_reasons: sufficiencyReasons,
    missing_aspects: missingAspects,
    improvement_tips: improvementTips,
    improved_example: extraction.improved_example ?? null,
    feedback: {
      summary: extraction.feedback_draft ?? null,
      evaluation_limits:
        "Evaluasi ini hanya menilai bukti eksplisit pada transkrip jawaban menggunakan rubrik STAR terstruktur, bukan keputusan rekrutmen."
    },
    evaluator_source: "ai_extraction+deterministic_be"
  };
}

/**
 * Honest safe fallback when external AI/ML service is unavailable, timed out, or returned invalid output.
 * NEVER fabricates a numeric score or pretends AI evaluation succeeded.
 */
export function buildSafeFallbackEvaluation(params: {
  rubric: RubricConfig;
  errorCode: string;
}): DeterministicScoringOutput {
  const maxScore = params.rubric.scoringRules?.scale_max ?? 4;
  const dimensionResults = {} as Record<CanonicalDimension, DimensionResult>;

  for (const dim of CANONICAL_DIMENSIONS) {
    dimensionResults[dim] = {
      level: null,
      evidence_status: "AMBIGUOUS",
      weight: params.rubric.weights[dim] ?? DEFAULT_WEIGHTS[dim],
      evidence_count: 0,
      max_score: maxScore
    };
  }

  return {
    status: "INSUFFICIENT_EVIDENCE",
    overall_score: null,
    dimension_results: dimensionResults,
    sufficiency_reasons: [`AI_FALLBACK_${params.errorCode}`],
    missing_aspects: [
      "Layanan ekstraksi bukti AI sedang tidak tersedia sehingga bukti STAR belum dapat diverifikasi."
    ],
    improvement_tips: [
      "Jawabanmu tetap tersimpan dengan aman. Silakan tekan Coba Evaluasi Ulang nanti tanpa perlu mengetik ulang jawaban."
    ],
    improved_example: null,
    feedback: {
      summary:
        "Evaluasi otomatis terbatas karena layanan AI/ML sedang tidak dapat dijangkau. Tidak ada skor palsu yang dibuat.",
      fallback_used: true,
      error_code: params.errorCode
    },
    evaluator_source: "safe_fallback_no_ai"
  };
}
