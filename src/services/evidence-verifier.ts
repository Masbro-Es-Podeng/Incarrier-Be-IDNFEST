import type { VerifiedEvidenceQuote } from "../db/schema/interview.js";
import type { AiEvidenceExtractionResponse } from "./ai-service.client.js";

export type CanonicalDimension =
  | "SITUATION"
  | "TASK"
  | "ACTION"
  | "RESULT"
  | "RELEVANCE"
  | "COMMUNICATION_CLARITY";

export type CanonicalEvidenceStatus =
  | "EVIDENCE_FOUND"
  | "NOT_MENTIONED"
  | "AMBIGUOUS"
  | "NOT_APPLICABLE";

export const CANONICAL_DIMENSIONS: readonly CanonicalDimension[] = [
  "SITUATION",
  "TASK",
  "ACTION",
  "RESULT",
  "RELEVANCE",
  "COMMUNICATION_CLARITY"
] as const;

export function normalizeDimension(raw: string): CanonicalDimension {
  const upper = raw.trim().toUpperCase();
  if (upper === "CLARITY" || upper === "COMMUNICATION_CLARITY") {
    return "COMMUNICATION_CLARITY";
  }
  if (
    upper === "SITUATION" ||
    upper === "TASK" ||
    upper === "ACTION" ||
    upper === "RESULT" ||
    upper === "RELEVANCE"
  ) {
    return upper;
  }
  throw new Error(`Unsupported evaluation dimension: ${raw}`);
}

export type RejectedEvidenceRecord = {
  dimension: CanonicalDimension;
  reason: string;
  claimed_quote_length: number;
  claimed_start_offset: number | null;
  claimed_end_offset: number | null;
};

export type VerifiedDimensionBucket = {
  dimension: CanonicalDimension;
  status: CanonicalEvidenceStatus;
  quotes: VerifiedEvidenceQuote[];
};

export type EvidenceVerificationResult = {
  verifiedQuotes: VerifiedEvidenceQuote[];
  rejectedEvidence: RejectedEvidenceRecord[];
  byDimension: Record<CanonicalDimension, VerifiedDimensionBucket>;
};

/**
 * Verifies every AI-proposed evidence quote against the exact submitted transcript.
 * Quotes that do not appear verbatim in the transcript are strictly rejected.
 */
export function verifyEvidenceExtraction(
  transcript: string,
  extraction: AiEvidenceExtractionResponse
): EvidenceVerificationResult {
  const verifiedQuotes: VerifiedEvidenceQuote[] = [];
  const rejectedEvidence: RejectedEvidenceRecord[] = [];

  const byDimension = Object.fromEntries(
    CANONICAL_DIMENSIONS.map((dim) => [
      dim,
      {
        dimension: dim,
        status: "NOT_MENTIONED" as CanonicalEvidenceStatus,
        quotes: [] as VerifiedEvidenceQuote[]
      }
    ])
  ) as Record<CanonicalDimension, VerifiedDimensionBucket>;

  const hadRejectedForDimension = new Set<CanonicalDimension>();

  for (const item of extraction.evidence) {
    const dimension = normalizeDimension(item.dimension);
    const bucket = byDimension[dimension];

    if (item.status !== "EVIDENCE_FOUND") {
      if (bucket.quotes.length === 0) {
        bucket.status = item.status;
      }
      continue;
    }

    const quote = item.quote?.trim() ?? "";
    if (quote.length === 0) {
      hadRejectedForDimension.add(dimension);
      rejectedEvidence.push({
        dimension,
        reason: "EMPTY_QUOTE_FOR_EVIDENCE_FOUND",
        claimed_quote_length: 0,
        claimed_start_offset: item.start_offset ?? null,
        claimed_end_offset: item.end_offset ?? null
      });
      continue;
    }

    // Verify exact substring match (prefer provided offsets if exact, otherwise locate exact index)
    let verifiedStart = -1;
    let verifiedEnd = -1;

    if (
      typeof item.start_offset === "number" &&
      typeof item.end_offset === "number" &&
      item.end_offset > item.start_offset &&
      item.end_offset <= transcript.length &&
      transcript.slice(item.start_offset, item.end_offset) === quote
    ) {
      verifiedStart = item.start_offset;
      verifiedEnd = item.end_offset;
    } else {
      const idx = transcript.indexOf(quote);
      if (idx !== -1) {
        verifiedStart = idx;
        verifiedEnd = idx + quote.length;
      }
    }

    if (verifiedStart === -1) {
      hadRejectedForDimension.add(dimension);
      rejectedEvidence.push({
        dimension,
        reason: "QUOTE_NOT_FOUND_IN_TRANSCRIPT",
        claimed_quote_length: quote.length,
        claimed_start_offset: item.start_offset ?? null,
        claimed_end_offset: item.end_offset ?? null
      });
      continue;
    }

    const verified: VerifiedEvidenceQuote = {
      dimension,
      quote,
      start_offset: verifiedStart,
      end_offset: verifiedEnd,
      confidence: item.confidence ?? null,
      rationale: item.rationale ?? null
    };
    verifiedQuotes.push(verified);
    bucket.quotes.push(verified);
    bucket.status = "EVIDENCE_FOUND";
  }

  // If a dimension claimed EVIDENCE_FOUND but all quotes were fabricated/rejected, downgrade to AMBIGUOUS
  for (const dim of hadRejectedForDimension) {
    if (byDimension[dim].quotes.length === 0 && byDimension[dim].status === "NOT_MENTIONED") {
      byDimension[dim].status = "AMBIGUOUS";
    }
  }

  return {
    verifiedQuotes,
    rejectedEvidence,
    byDimension
  };
}
