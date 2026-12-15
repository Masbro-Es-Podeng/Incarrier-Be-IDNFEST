import { env } from "../config/env.js";
import {
  aiEvaluationRequestSchema,
  aiEvaluationResponseSchema,
  type AiEvaluationRequest,
  type AiEvaluationResponse
} from "../schemas/ai-evaluation.js";

export class AiServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

/**
 * Backend-to-AI service client.
 * Call this from an application service after the backend has verified
 * that the authenticated user owns the requested interview turn.
 */
export async function evaluateWithAiService(
  input: AiEvaluationRequest,
  metadata: { requestId: string; idempotencyKey: string }
): Promise<AiEvaluationResponse> {
  const validatedInput = aiEvaluationRequestSchema.parse(input);

  if (!env.AI_SERVICE_API_KEY) {
    throw new AiServiceError("AI_SERVICE_API_KEY is not configured.");
  }

  const url = new URL("/internal/v1/evaluations", env.AI_SERVICE_BASE_URL);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.AI_SERVICE_API_KEY}`,
        "X-Request-Id": metadata.requestId,
        "Idempotency-Key": metadata.idempotencyKey
      },
      body: JSON.stringify(validatedInput),
      signal: AbortSignal.timeout(env.AI_SERVICE_TIMEOUT_MS)
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new AiServiceError("AI service request timed out.");
    }
    throw new AiServiceError("AI service is unreachable.");
  }

  if (!response.ok) {
    throw new AiServiceError(
      `AI service returned HTTP ${response.status}.`,
      response.status
    );
  }

  let responseBody: unknown;
  try {
    responseBody = await response.json();
  } catch {
    throw new AiServiceError("AI service returned an invalid JSON response.");
  }

  const parsed = aiEvaluationResponseSchema.safeParse(responseBody);
  if (!parsed.success) {
    throw new AiServiceError("AI service response does not match the agreed contract.");
  }

  return parsed.data;
}
