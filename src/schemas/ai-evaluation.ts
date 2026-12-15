import { z } from "zod";

export const evaluationDimensionNames = [
  "SITUATION",
  "TASK",
  "ACTION",
  "RESULT",
  "RELEVANCE",
  "COMMUNICATION_CLARITY"
] as const;

export const evidenceStatusSchema = z.enum([
  "NOT_MENTIONED",
  "AMBIGUOUS",
  "EVIDENCE_FOUND",
  "NOT_APPLICABLE"
]);

export const aiEvaluationRequestSchema = z.object({
  request_id: z.string().uuid(),
  turn_id: z.string().min(1).max(128),
  question: z.object({
    id: z.string().min(1).max(128),
    version: z.string().min(1).max(64),
    text: z.string().min(1).max(2000),
    expected_competencies: z.array(z.string().min(1).max(100)).max(30).optional()
  }),
  answer: z.object({
    transcript: z.string().min(1).max(12000),
    language: z.string().min(2).max(20),
    source: z.enum(["text", "voice"]),
    user_edited: z.boolean(),
    stt_confidence: z.number().min(0).max(1).optional()
  }),
  rubric: z.object({
    id: z.string().min(1).max(64),
    version: z.string().min(1).max(64)
  })
});

const evidenceSchema = z.object({
  quote: z.string().min(1),
  start_char: z.number().int().nonnegative().optional(),
  end_char: z.number().int().positive().optional()
});

const dimensionSchema = z.object({
  name: z.enum(evaluationDimensionNames),
  weight: z.number().min(0).max(100),
  score: z.number().min(0).max(4).nullable(),
  max_score: z.literal(4),
  evidence_status: evidenceStatusSchema,
  evidence: z.array(evidenceSchema),
  reason: z.string().min(1).max(2000)
});

export const aiEvaluationResponseSchema = z.object({
  evaluation_id: z.string().min(1),
  request_id: z.string().uuid(),
  turn_id: z.string().min(1),
  status: z.enum(["COMPLETED", "INSUFFICIENT_EVIDENCE"]),
  overall_score: z.number().min(0).max(100).nullable(),
  dimensions: z.array(dimensionSchema).length(6),
  feedback: z.object({
    summary: z.string().min(1).max(3000),
    strengths: z.array(z.string().min(1)).max(10),
    improvements: z.array(z.string().min(1)).max(10),
    next_action: z.string().min(1).max(1000)
  }),
  versions: z.object({
    model: z.string().min(1),
    rubric: z.string().min(1),
    prompt: z.string().min(1)
  }),
  processing_ms: z.number().int().nonnegative()
});

export type AiEvaluationRequest = z.infer<typeof aiEvaluationRequestSchema>;
export type AiEvaluationResponse = z.infer<typeof aiEvaluationResponseSchema>;
