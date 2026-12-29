import { z } from "zod";
import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import { logger } from "../observability/logger.js";

export const aiDimensionInputSchema = z.enum([
  "situation",
  "task",
  "action",
  "result",
  "relevance",
  "clarity"
]);

export const aiEvidenceStatusSchema = z.enum([
  "EVIDENCE_FOUND",
  "NOT_MENTIONED",
  "AMBIGUOUS",
  "NOT_APPLICABLE"
]);

export const aiEvidenceExtractionRequestSchema = z
  .object({
    request_id: z.string().min(1),
    session_id: z.string().min(1),
    turn_id: z.string().min(1),
    attempt_id: z.string().min(1),
    target_role: z.string().min(1),
    company_name: z.string().nullable().optional(),
    job_description: z.string().nullable().optional(),
    experience_level: z.string().optional(),
    interview_type: z.string().optional(),
    question: z.string().min(1),
    locale: z.string().min(2),
    transcript: z.string().min(1),
    transcript_version: z.number().int().positive(),
    question_version: z.string().min(1),
    rubric_version: z.string().min(1),
    model_manifest_version: z.string().min(1),
    dimensions: z.array(aiDimensionInputSchema).min(1)
  })
  .strict();

export const aiEvidenceItemSchema = z
  .object({
    dimension: z.enum([
      "situation",
      "task",
      "action",
      "result",
      "relevance",
      "clarity",
      "SITUATION",
      "TASK",
      "ACTION",
      "RESULT",
      "RELEVANCE",
      "COMMUNICATION_CLARITY"
    ]),
    status: aiEvidenceStatusSchema,
    quote: z.string().nullable().optional(),
    start_offset: z.number().int().min(0).nullable().optional(),
    end_offset: z.number().int().min(0).nullable().optional(),
    confidence: z.number().min(0).max(1).nullable().optional(),
    rationale: z.string().nullable().optional()
  })
  .strict();

/**
 * Supports the existing v1 evidence-extraction response while also accepting
 * optional AI/ML-computed evaluation fields (overall_score, dimension_scores,
 * strengths, weaknesses, star_analysis, evaluation_version) once agreed with AI/ML.
 */
export const aiEvidenceExtractionResponseSchema = z
  .object({
    request_id: z.string().min(1),
    extraction_status: z.enum(["COMPLETED", "INSUFFICIENT_EVIDENCE", "PARTIAL"]),
    evidence: z.array(aiEvidenceItemSchema),
    missing_aspects: z.array(z.string()).default([]),
    feedback_draft: z.string().nullable().optional(),
    improvement_tips: z.array(z.string()).optional(),
    improved_example: z.string().nullable().optional(),
    model_manifest_version: z.string().min(1),
    prompt_version: z.string().nullable().optional(),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    dimension_scores: z.record(z.string(), z.number().min(0).max(100).nullable()).optional(),
    strengths: z.array(z.string()).optional(),
    weaknesses: z.array(z.string()).optional(),
    star_analysis: z.record(z.string(), z.unknown()).nullable().optional(),
    evaluation_version: z.string().nullable().optional()
  })
  .strict();

export const aiConversationHistoryItemSchema = z
  .object({
    turn_id: z.string().min(1),
    turn_order: z.number().int().positive(),
    question_text: z.string().min(1),
    question_type: z.string().min(1),
    is_follow_up: z.boolean(),
    parent_turn_id: z.string().nullable(),
    transcript: z.string().nullable(),
    evaluation_status: z.string().nullable(),
    evaluation_summary: z.string().nullable(),
    overall_score: z.number().min(0).max(100).nullable(),
    missing_aspects: z.array(z.string()),
    relevant_evidence: z.array(
      z
        .object({
          dimension: z.string().min(1),
          quote: z.string().min(1),
          rationale: z.string().nullable()
        })
        .strict()
    )
  })
  .strict();

/**
 * Active contract for adaptive single-question generation (AI/ML FastAPI).
 * Implemented at POST /internal/v1/interview/next-question.
 */
export const aiNextQuestionRequestSchema = z
  .object({
    request_id: z.string().min(1),
    session_id: z.string().min(1),
    locale: z.string().min(2),
    max_questions: z.number().int().min(1).max(30),
    current_question_count: z.number().int().min(0).max(30),
    interview_context: z
      .object({
        target_role: z.string().min(1),
        company_name: z.string().nullable(),
        job_description: z.string().nullable(),
        experience_level: z.string().min(1),
        interview_type: z.string().min(1),
        additional_context: z.string().nullable()
      })
      .strict(),
    candidate_profile: z
      .object({
        education_context: z.string().nullable(),
        major: z.string().nullable(),
        work_experience: z.string().nullable(),
        organization_experience: z.string().nullable(),
        project_experience: z.string().nullable(),
        highlighted_skills: z.array(z.string())
      })
      .strict(),
    conversation_history: z.array(aiConversationHistoryItemSchema)
  })
  .strict();

export const aiNextQuestionItemSchema = z
  .object({
    question_text: z.string().trim().min(1),
    question_type: z.enum([
      "introduction",
      "motivation",
      "experience",
      "problem_solving",
      "collaboration",
      "communication",
      "ethics_safety",
      "situational"
    ]),
    level: z.enum(["entry", "junior", "intermediate", "senior"]),
    competency_tags: z.array(z.string().trim().min(1)),
    probes: z.array(z.string().trim().min(1)),
    is_follow_up: z.boolean(),
    parent_turn_id: z.string().uuid().nullable().optional(),
    question_version: z.string().min(1).nullable().optional()
  })
  .strict();

export const aiNextQuestionResponseSchema = z
  .object({
    request_id: z.string().min(1),
    question: aiNextQuestionItemSchema,
    prompt_version: z.string().min(1).nullable().optional(),
    model_manifest_version: z.string().min(1).nullable().optional()
  })
  .strict();

export const aiSessionReportRequestSchema = z
  .object({
    request_id: z.string().min(1),
    session_id: z.string().min(1),
    target_role: z.string().min(1),
    company_name: z.string().nullable().optional(),
    experience_level: z.string().min(1),
    interview_type: z.string().min(1),
    locale: z.string().min(2),
    turns: z.array(
      z.object({
        turn_id: z.string().min(1),
        turn_order: z.number().int().positive(),
        question_text: z.string().min(1),
        transcript: z.string().nullable(),
        evaluation_status: z.string().nullable(),
        overall_score: z.number().nullable()
      })
    )
  })
  .strict();

export const aiSessionReportResponseSchema = z
  .object({
    request_id: z.string().min(1),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    dimension_scores: z.record(z.string(), z.number().min(0).max(100).nullable()).default({}),
    strengths: z.array(z.string()).default([]),
    weaknesses: z.array(z.string()).default([]),
    improvement_suggestions: z.array(z.string()).default([]),
    summary_text: z.string().nullable().optional(),
    star_analysis: z.record(z.string(), z.unknown()).nullable().optional(),
    evaluation_version: z.string().nullable().optional(),
    model_manifest_version: z.string().nullable().optional()
  })
  .strict();

export const aiLearningPathTestTypeSchema = z.enum([
  "multiple_choice",
  "error_spotting",
  "star_scenario"
]);

export const aiLearningPathExperienceLevelSchema = z.enum([
  "entry",
  "junior",
  "intermediate",
  "senior"
]);

export const aiLearningPathTestOptionSchema = z
  .object({
    option_id: z.string().min(1),
    text: z.string().min(1)
  })
  .strict();

export const aiLearningPathTestItemSchema = z
  .object({
    item_id: z.string().min(1),
    test_type: aiLearningPathTestTypeSchema,
    target_dimension: z.string().min(1),
    difficulty: aiLearningPathExperienceLevelSchema.default("entry"),
    prompt: z.string().min(1),
    context_excerpt: z.string().nullable().optional().default(null),
    options: z.array(aiLearningPathTestOptionSchema).default([]),
    correct_option_id: z.string().nullable().optional().default(null),
    explanation: z.string().min(1),
    expected_elements: z.array(z.string()).default([]),
    points: z.number().int().min(1).max(100).default(10)
  })
  .strict();

export const aiLearningPathModuleSchema = z
  .object({
    module_id: z.string().min(1),
    order: z.number().int().min(1),
    title: z.string().min(1),
    target_dimension: z.string().min(1),
    priority: z.enum(["high", "medium", "low"]),
    objective: z.string().min(1),
    estimated_minutes: z.number().int().min(5).max(180),
    pass_threshold_score: z.number().min(0).max(100).default(70),
    practice_tips: z.array(z.string()).default([]),
    test_items: z.array(aiLearningPathTestItemSchema).min(1)
  })
  .strict();

export const aiLearningPathGenerateRequestSchema = z
  .object({
    request_id: z.string().min(1),
    user_id: z.string().min(1).optional(),
    target_role: z.string().min(1),
    experience_level: aiLearningPathExperienceLevelSchema,
    language: z.enum(["id", "en"]),
    weak_dimensions: z.array(z.string()).default([]),
    dimension_scores: z.record(z.string(), z.number().min(0).max(100)).default({}),
    recurring_mistakes: z.array(z.string()).default([]),
    max_modules: z.number().int().min(1).max(6).default(3),
    questions_per_module: z.number().int().min(1).max(5).default(3),
    include_test_types: z
      .array(aiLearningPathTestTypeSchema)
      .min(1)
      .default(["multiple_choice", "error_spotting", "star_scenario"]),
    redact_answer_keys: z.boolean().default(false)
  })
  .strict();

export const aiFeatureMetadataSchema = z
  .object({
    model_manifest_version: z.string().min(1).optional(),
    prompt_version: z.string().nullable().optional(),
    rubric_version: z.string().nullable().optional()
  })
  .passthrough();

export const aiLearningPathGenerateResponseSchema = z
  .object({
    request_id: z.string().nullable().optional(),
    path_id: z.string().min(1),
    target_role: z.string().min(1),
    experience_level: aiLearningPathExperienceLevelSchema,
    language: z.string().min(2),
    summary: z.string().min(1),
    focus_dimensions: z.array(z.string()),
    estimated_total_minutes: z.number().int().min(0),
    modules: z.array(aiLearningPathModuleSchema).min(1),
    answer_key_token: z.string().nullable().optional(),
    source: z.enum(["llm_validated", "llm", "deterministic_fallback"]),
    metadata: aiFeatureMetadataSchema
  })
  .passthrough();

export const aiLearningPathSubmissionSchema = z
  .object({
    item_id: z.string().min(1),
    selected_option_id: z.string().nullable().optional(),
    answer_text: z.string().max(12000).nullable().optional(),
    time_spent_seconds: z.number().min(0).nullable().optional()
  })
  .strict();

export const aiLearningPathGradeRequestSchema = z
  .object({
    request_id: z.string().min(1),
    path_id: z.string().min(1),
    module_id: z.string().min(1),
    pass_threshold_score: z.number().min(0).max(100),
    language: z.enum(["id", "en"]),
    answer_key_token: z.string().nullable().optional(),
    items: z.array(aiLearningPathTestItemSchema).min(1),
    submissions: z.array(aiLearningPathSubmissionSchema).min(1)
  })
  .strict();

export const aiLearningPathGradedItemSchema = z
  .object({
    item_id: z.string().min(1),
    test_type: aiLearningPathTestTypeSchema,
    target_dimension: z.string().min(1),
    earned_points: z.number().min(0),
    max_points: z.number().int().min(1),
    is_correct: z.boolean().nullable().optional(),
    status: z.enum([
      "CORRECT",
      "INCORRECT",
      "SCORED",
      "INSUFFICIENT_EVIDENCE",
      "UNANSWERED"
    ]),
    feedback: z.string(),
    verified_quotes: z.array(z.string()).default([]),
    mistakes: z.array(z.record(z.string(), z.unknown())).default([])
  })
  .passthrough();

export const aiLearningPathGradeResponseSchema = z
  .object({
    request_id: z.string().nullable().optional(),
    path_id: z.string().min(1),
    module_id: z.string().min(1),
    earned_points: z.number().min(0),
    max_points: z.number().int().min(1),
    score_percentage: z.number().min(0).max(100),
    passed: z.boolean(),
    pass_threshold_score: z.number().min(0).max(100),
    item_results: z.array(aiLearningPathGradedItemSchema),
    weak_dimensions_remaining: z.array(z.string()).default([]),
    detected_mistakes: z.array(z.record(z.string(), z.unknown())).default([]),
    next_recommendation: z.string(),
    data_provenance: z.record(z.string(), z.unknown()).optional(),
    metadata: aiFeatureMetadataSchema
  })
  .passthrough();

export const aiCoachingMistakeItemSchema = z
  .object({
    code: z.enum([
      "MISSING_STAR_DIMENSION",
      "TEAM_ONLY_CONTRIBUTION",
      "VAGUE_OR_UNMEASURED_RESULT",
      "OFF_TOPIC_OR_LOW_RELEVANCE",
      "TOO_SHORT_OR_INCOMPLETE",
      "WEAK_STRUCTURE_CLARITY",
      "EXCESSIVE_FILLER_WORDS"
    ]),
    dimension: z.string().min(1),
    severity: z.enum(["high", "medium", "low"]),
    title: z.string(),
    explanation: z.string(),
    evidence_excerpt: z.string().nullable().optional().default(null),
    correction_instruction: z.string(),
    before_after_template: z.string()
  })
  .strict();

export const aiCoachingDataProvenanceSchema = z
  .object({
    data_source: z.literal("realtime_actual_data"),
    evaluated_at: z.string().min(1),
    captured_at: z.string().nullable().optional(),
    is_final: z.boolean(),
    records_processed: z.number().int().min(0),
    verified_quotes_count: z.number().int().min(0),
    unverified_quotes_discarded: z.number().int().min(0),
    grounded_only: z.boolean()
  })
  .strict();

export const aiCoachingMetadataSchema = z
  .object({
    model: z.string().min(1),
    prompt_version: z.string().nullable().optional(),
    rubric_version: z.string().min(1),
    extractor_version: z.string().min(1)
  })
  .strict();

export const aiCoachingTurnDataInputSchema = z
  .object({
    turn_id: z.string().nullable().optional(),
    question_id: z.string().nullable().optional(),
    question: z.string().nullable().optional(),
    transcript: z.string().nullable().optional(),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    dimension_scores: z.record(z.string(), z.number()).default({}),
    evaluation_status: z.string().nullable().optional(),
    verified_quotes: z.array(z.string()).default([])
  })
  .strict();

export const aiCoachingReviewRequestSchema = z
  .object({
    request_id: z.string().min(1).max(128).optional(),
    session_id: z.string().min(1).max(128).nullable().optional(),
    target_role: z.string().min(1).max(120).default("General"),
    language: z.enum(["id", "en"]).default("id"),
    question_id: z.string().max(128).nullable().optional(),
    question: z.string().max(2000).nullable().optional(),
    transcript: z.string().max(12000).nullable().optional(),
    turns: z.array(aiCoachingTurnDataInputSchema).default([])
  })
  .strict();

export const aiCoachingReviewResponseSchema = z
  .object({
    request_id: z.string().nullable().optional(),
    session_id: z.string().nullable().optional(),
    verdict: z.enum(["READY", "NEEDS_IMPROVEMENT", "INSUFFICIENT_EVIDENCE"]),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    dimension_reviews: z.array(
      z
        .object({
          dimension: z.string().min(1),
          score_0_to_4: z.number().nullable().optional(),
          score_0_to_100: z.number().nullable().optional(),
          status: z.string().min(1),
          rating_label: z.string(),
          verified_quotes: z.array(z.string()).default([]),
          comment: z.string()
        })
        .strict()
    ),
    strengths: z.array(z.string()),
    improvement_areas: z.array(z.string()),
    detected_mistakes: z.array(aiCoachingMistakeItemSchema),
    actionable_checklist: z.array(z.string()),
    review_narrative: z.string(),
    source: z.enum(["llm_validated", "deterministic_fallback"]),
    limitations: z.array(z.string()),
    validation_warnings: z.array(z.string()).default([]),
    data_provenance: aiCoachingDataProvenanceSchema,
    metadata: aiCoachingMetadataSchema
  })
  .strict();

export const aiCoachingSummaryStyleSchema = z.enum(["brief", "detailed", "bullet_points"]);

export const aiCoachingSummaryRequestSchema = z
  .object({
    request_id: z.string().min(1).max(128).optional(),
    session_id: z.string().min(1).max(128).nullable().optional(),
    target_role: z.string().min(1).max(120).default("General"),
    language: z.enum(["id", "en"]).default("id"),
    style: aiCoachingSummaryStyleSchema.default("brief"),
    question_id: z.string().max(128).nullable().optional(),
    question: z.string().max(2000).nullable().optional(),
    transcript: z.string().max(12000).nullable().optional(),
    turns: z.array(aiCoachingTurnDataInputSchema).default([])
  })
  .strict();

export const aiCoachingSummaryResponseSchema = z
  .object({
    request_id: z.string().nullable().optional(),
    session_id: z.string().nullable().optional(),
    style: aiCoachingSummaryStyleSchema,
    executive_summary: z.string(),
    key_points: z.array(z.string()),
    verified_highlights: z.array(z.string()),
    top_gaps: z.array(z.string()),
    next_focus: z.string(),
    metrics: z
      .object({
        total_turns: z.number().int().min(0),
        scored_turns: z.number().int().min(0),
        insufficient_turns: z.number().int().min(0),
        average_score: z.number().nullable().optional(),
        strongest_dimension: z.string().nullable().optional(),
        weakest_dimension: z.string().nullable().optional()
      })
      .strict(),
    source: z.enum(["llm_validated", "deterministic_fallback"]),
    validation_warnings: z.array(z.string()).default([]),
    data_provenance: aiCoachingDataProvenanceSchema,
    metadata: aiCoachingMetadataSchema
  })
  .strict();

export const aiCoachingInstructorRequestSchema = z
  .object({
    request_id: z.string().min(1).max(128).optional(),
    turn_id: z.string().max(128).nullable().optional(),
    question_id: z.string().max(128).nullable().optional(),
    question: z.string().min(1).max(2000),
    transcript: z.string().min(1).max(12000),
    target_role: z.string().min(1).max(120).default("General"),
    experience_level: aiLearningPathExperienceLevelSchema.default("entry"),
    language: z.enum(["id", "en"]).default("id"),
    user_question: z.string().max(1000).nullable().optional()
  })
  .strict();

export const aiCoachingInstructorResponseSchema = z
  .object({
    request_id: z.string().nullable().optional(),
    turn_id: z.string().nullable().optional(),
    overall_status: z.string().min(1),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    mistakes: z.array(aiCoachingMistakeItemSchema),
    mistake_count_by_severity: z.record(z.string(), z.number().int().min(0)),
    instructor_guidance: z.string(),
    step_by_step_fix: z.array(z.string()),
    practice_drill: z.string(),
    answer_structure_template: z.string(),
    source: z.enum(["llm_validated", "deterministic_fallback"]),
    validation_warnings: z.array(z.string()).default([]),
    data_provenance: aiCoachingDataProvenanceSchema,
    metadata: aiCoachingMetadataSchema
  })
  .strict();

export const aiTrackingRecordInputSchema = z
  .object({
    record_id: z.string().min(1),
    record_type: z
      .enum(["interview_turn", "interview_session", "learning_test"])
      .default("interview_session"),
    recorded_at: z.string().min(1),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    dimension_scores: z.record(z.string(), z.number()).default({}),
    evaluation_status: z.string().nullable().optional(),
    mistake_codes: z.array(z.string()).default([]),
    duration_seconds: z.number().min(0).nullable().optional()
  })
  .strict();

export const aiTrackingAnalyzeRequestSchema = z
  .object({
    request_id: z.string().min(1).max(128).optional(),
    user_id: z.string().min(1).max(128),
    target_role: z.string().min(1).max(120).default("General"),
    language: z.enum(["id", "en"]).default("id"),
    records: z.array(aiTrackingRecordInputSchema).min(1).max(200)
  })
  .strict();

export const aiTrackingAnalyzeResponseSchema = z
  .object({
    request_id: z.string().nullable().optional(),
    user_id: z.string().min(1),
    target_role: z.string().min(1),
    total_records: z.number().int().min(0),
    scored_records: z.number().int().min(0),
    insufficient_records: z.number().int().min(0),
    trend: z.enum(["improving", "stable", "declining", "insufficient_data"]),
    score_summary: z
      .object({
        latest_score: z.number().nullable().optional(),
        earliest_score: z.number().nullable().optional(),
        average_score: z.number().nullable().optional(),
        best_score: z.number().nullable().optional(),
        lowest_score: z.number().nullable().optional(),
        delta_from_start: z.number().nullable().optional(),
        recent_vs_previous_delta: z.number().nullable().optional()
      })
      .strict(),
    dimension_progress: z.array(
      z
        .object({
          dimension: z.string().min(1),
          attempts: z.number().int().min(0),
          average_score: z.number(),
          latest_score: z.number(),
          delta: z.number().nullable().optional(),
          mastery_level: z.enum([
            "not_started",
            "beginner",
            "developing",
            "proficient",
            "strong"
          ]),
          trend: z.enum(["improving", "stable", "declining", "insufficient_data"])
        })
        .strict()
    ),
    strongest_dimensions: z.array(z.string()),
    weakest_dimensions: z.array(z.string()),
    recurring_mistakes: z.array(
      z
        .object({
          code: z.string().min(1),
          occurrences: z.number().int().min(0),
          percentage_of_records: z.number(),
          status: z.enum(["persistent", "occasional", "improving"])
        })
        .strict()
    ),
    readiness_level: z.enum([
      "not_ready",
      "building_foundation",
      "almost_ready",
      "interview_ready",
      "insufficient_data"
    ]),
    recommended_focus_dimensions: z.array(z.string()),
    timeline: z.array(
      z
        .object({
          record_id: z.string().min(1),
          recorded_at: z.string().min(1),
          record_type: z.string().min(1),
          overall_score: z.number().nullable().optional(),
          evaluation_status: z.string().nullable().optional()
        })
        .strict()
    ),
    insights: z.array(z.string()),
    data_provenance: aiCoachingDataProvenanceSchema
  })
  .strict();

export type AiCoachingReviewRequest = z.infer<typeof aiCoachingReviewRequestSchema>;
export type AiCoachingReviewResponse = z.infer<typeof aiCoachingReviewResponseSchema>;
export type AiCoachingSummaryStyle = z.infer<typeof aiCoachingSummaryStyleSchema>;
export type AiCoachingSummaryRequest = z.infer<typeof aiCoachingSummaryRequestSchema>;
export type AiCoachingSummaryResponse = z.infer<typeof aiCoachingSummaryResponseSchema>;
export type AiCoachingInstructorRequest = z.infer<typeof aiCoachingInstructorRequestSchema>;
export type AiCoachingInstructorResponse = z.infer<typeof aiCoachingInstructorResponseSchema>;
export const aiRealtimeTelemetrySchema = z
  .object({
    source_modality: z.enum(["voice", "text"]).default("text"),
    speaking_duration_seconds: z.number().min(0).nullable().optional(),
    response_latency_ms: z.number().int().min(0).nullable().optional(),
    pause_count: z.number().int().min(0).nullable().optional(),
    transcript_edited: z.boolean().default(false)
  })
  .strict();

export const aiRealtimeAssessmentRequestSchema = z
  .object({
    request_id: z.string().min(1).max(128).optional(),
    session_id: z.string().min(1).max(128),
    turn_id: z.string().min(1).max(128),
    question_id: z.string().max(128).nullable().optional(),
    question: z.string().min(1).max(2000),
    transcript: z.string().min(1).max(12000),
    language: z.enum(["id", "en"]).default("id"),
    target_role: z.string().min(1).max(120).default("General"),
    captured_at: z.string().nullable().optional(),
    is_final: z.boolean().default(false),
    telemetry: aiRealtimeTelemetrySchema.nullable().optional(),
    previous_turns: z
      .array(
        z
          .object({
            turn_id: z.string().min(1),
            overall_score: z.number().min(0).max(100).nullable().optional(),
            evaluation_status: z.string().nullable().optional(),
            dimension_scores: z.record(z.string(), z.number()).default({})
          })
          .strict()
      )
      .default([])
  })
  .strict();

export const aiRealtimeAssessmentResponseSchema = z
  .object({
    request_id: z.string().nullable().optional(),
    session_id: z.string().min(1),
    turn_id: z.string().min(1),
    assessment_status: z.enum([
      "SCORED",
      "INSUFFICIENT_EVIDENCE",
      "INVALID",
      "STREAMING_PARTIAL"
    ]),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    rubric_score_0_to_4: z.number().min(0).max(4).nullable().optional(),
    dimension_scores: z.record(z.string(), z.unknown()).default({}),
    delivery_metrics: z
      .object({
        word_count: z.number().int().min(0),
        speaking_duration_seconds: z.number().nullable().optional(),
        words_per_minute: z.number().nullable().optional(),
        pacing_status: z.enum(["too_slow", "optimal", "too_fast", "not_measured"]),
        filler_word_count: z.number().int().min(0),
        filler_words_found: z.array(z.string()),
        filler_ratio_percent: z.number(),
        star_coverage_ratio: z.number(),
        response_latency_ms: z.number().int().nullable().optional(),
        pause_count: z.number().int().nullable().optional()
      })
      .strict(),
    live_mistakes: z.array(aiCoachingMistakeItemSchema).default([]),
    suggested_probe: z
      .object({
        probe_id: z.string(),
        dimension: z.string(),
        prompt: z.string(),
        reason: z.string().optional(),
        source: z.string().optional()
      })
      .passthrough()
      .nullable()
      .optional(),
    session_snapshot: z
      .object({
        session_turn_count: z.number().int().min(0),
        scored_turn_count: z.number().int().min(0),
        live_session_average_score: z.number().nullable().optional(),
        delta_vs_previous_turn: z.number().nullable().optional(),
        live_trend: z.enum(["improving", "stable", "declining", "insufficient_data"])
      })
      .strict(),
    data_provenance: aiCoachingDataProvenanceSchema,
    metadata: aiCoachingMetadataSchema
  })
  .strict();

export type AiRealtimeAssessmentRequest = z.infer<typeof aiRealtimeAssessmentRequestSchema>;
export type AiRealtimeAssessmentResponse = z.infer<typeof aiRealtimeAssessmentResponseSchema>;

export type AiTrackingAnalyzeRequest = z.infer<typeof aiTrackingAnalyzeRequestSchema>;
export type AiTrackingAnalyzeResponse = z.infer<typeof aiTrackingAnalyzeResponseSchema>;

export type AiEvidenceExtractionRequest = z.infer<typeof aiEvidenceExtractionRequestSchema>;
export type AiEvidenceExtractionResponse = z.infer<typeof aiEvidenceExtractionResponseSchema>;
export type AiConversationHistoryItem = z.infer<typeof aiConversationHistoryItemSchema>;
export type AiNextQuestionRequest = z.infer<typeof aiNextQuestionRequestSchema>;
export type AiNextQuestionResponse = z.infer<typeof aiNextQuestionResponseSchema>;
export type AiSessionReportRequest = z.infer<typeof aiSessionReportRequestSchema>;
export type AiSessionReportResponse = z.infer<typeof aiSessionReportResponseSchema>;
export type AiLearningPathExperienceLevel = z.infer<typeof aiLearningPathExperienceLevelSchema>;
export type AiLearningPathTestItem = z.infer<typeof aiLearningPathTestItemSchema>;
export type AiLearningPathModule = z.infer<typeof aiLearningPathModuleSchema>;
export type AiLearningPathGenerateRequest = z.infer<typeof aiLearningPathGenerateRequestSchema>;
export type AiLearningPathGenerateResponse = z.infer<typeof aiLearningPathGenerateResponseSchema>;
export type AiLearningPathGradeRequest = z.infer<typeof aiLearningPathGradeRequestSchema>;
export type AiLearningPathGradeResponse = z.infer<typeof aiLearningPathGradeResponseSchema>;

export const SUPPORTED_INTERVIEW_LOCALES = ["id-ID", "en-US"] as const;
export const CANONICAL_LEARNING_PATH_DIMENSIONS = [
  "situation",
  "task",
  "action",
  "result",
  "relevance",
  "communication_clarity"
] as const;

export function mapBeExperienceLevelToAi(
  level: string | null | undefined
): AiLearningPathExperienceLevel {
  const normalized = level?.trim().toLowerCase();
  switch (normalized) {
    case "none":
    case "entry":
      return "entry";
    case "beginner":
    case "junior":
      return "junior";
    case "intermediate":
      return "intermediate";
    case "advanced":
    case "senior":
      return "senior";
    default:
      throw new AppError(
        "UNSUPPORTED_EXPERIENCE_LEVEL",
        422,
        `Unsupported experience level '${level ?? ""}' for AI Learning Path mapping.`
      );
  }
}

export function mapBeLocaleToAiLanguage(locale: string | null | undefined): "id" | "en" {
  const trimmed = locale?.trim();
  if (trimmed === "id-ID") return "id";
  if (trimmed === "en-US") return "en";
  throw new AppError(
    "UNSUPPORTED_LOCALE",
    422,
    `Unsupported interview locale '${locale ?? ""}'. Supported locales: ${SUPPORTED_INTERVIEW_LOCALES.join(", ")}.`
  );
}

export type AiServiceErrorCode =
  | "AI_SERVICE_NOT_CONFIGURED"
  | "AI_SERVICE_TIMEOUT"
  | "AI_SERVICE_UNREACHABLE"
  | "AI_SERVICE_HTTP_ERROR"
  | "AI_SERVICE_INVALID_RESPONSE";

export class AiServiceError extends Error {
  constructor(
    public readonly code: AiServiceErrorCode,
    message: string,
    public readonly statusCode?: number,
    public readonly retryable = false
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

function isTransientHttpStatus(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type AiServiceClientOptions = {
  baseUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  fetchImpl?: typeof fetch;
};

async function postToAiService<TReq, TRes>(params: {
  path: string;
  requestSchema: z.ZodType<TReq, z.ZodTypeDef, unknown>;
  responseSchema: z.ZodType<TRes, z.ZodTypeDef, unknown>;
  input: TReq;
  metadata: { requestId: string; idempotencyKey: string };
  options?: AiServiceClientOptions;
}): Promise<TRes> {
  const validatedInput = params.requestSchema.parse(params.input);
  const options = params.options ?? {};
  const baseUrl = (
    options.baseUrl !== undefined ? options.baseUrl : (process.env.AI_SERVICE_BASE_URL ?? "")
  ).trim();
  const apiKey = (
    options.apiKey !== undefined ? options.apiKey : (process.env.AI_SERVICE_API_KEY ?? "")
  ).trim();
  const timeoutMs = options.timeoutMs ?? env.AI_SERVICE_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? env.AI_SERVICE_MAX_RETRIES;
  const retryBaseDelayMs = options.retryBaseDelayMs ?? env.AI_SERVICE_RETRY_BASE_DELAY_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!baseUrl || !apiKey) {
    throw new AiServiceError(
      "AI_SERVICE_NOT_CONFIGURED",
      !baseUrl && !apiKey
        ? "AI_SERVICE_BASE_URL and AI_SERVICE_API_KEY are not configured."
        : !baseUrl
          ? "AI_SERVICE_BASE_URL is not configured."
          : "AI_SERVICE_API_KEY is not configured.",
      503,
      false
    );
  }

  let url: URL;
  try {
    url = new URL(params.path, baseUrl);
  } catch {
    throw new AiServiceError(
      "AI_SERVICE_NOT_CONFIGURED",
      "AI_SERVICE_BASE_URL is not a valid URL.",
      503,
      false
    );
  }
  let lastError: AiServiceError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-API-Key": apiKey,
          Authorization: `Bearer ${apiKey}`,
          "X-Request-Id": params.metadata.requestId,
          "Idempotency-Key": params.metadata.idempotencyKey
        },
        body: JSON.stringify(validatedInput),
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (!response.ok) {
        const retryable = isTransientHttpStatus(response.status);
        lastError = new AiServiceError(
          "AI_SERVICE_HTTP_ERROR",
          `AI service returned HTTP ${response.status}.`,
          response.status,
          retryable
        );
        if (retryable && attempt < maxRetries) {
          await sleep(retryBaseDelayMs * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      let rawJson: unknown;
      try {
        rawJson = await response.json();
      } catch {
        throw new AiServiceError(
          "AI_SERVICE_INVALID_RESPONSE",
          "AI service returned malformed JSON.",
          502,
          false
        );
      }

      const parsed = params.responseSchema.safeParse(rawJson);
      if (!parsed.success) {
        logger.warn("ai_service_schema_mismatch", {
          request_id: params.metadata.requestId,
          path: params.path,
          issue_count: parsed.error.issues.length
        });
        throw new AiServiceError(
          "AI_SERVICE_INVALID_RESPONSE",
          "AI service response failed strict contract validation.",
          502,
          false
        );
      }

      return parsed.data;
    } catch (error) {
      if (error instanceof AiServiceError) {
        throw error;
      }
      const isTimeout =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      lastError = new AiServiceError(
        isTimeout ? "AI_SERVICE_TIMEOUT" : "AI_SERVICE_UNREACHABLE",
        isTimeout ? "AI service request timed out." : "AI service is unreachable.",
        isTimeout ? 504 : 503,
        true
      );
      if (attempt < maxRetries) {
        await sleep(retryBaseDelayMs * (attempt + 1));
        continue;
      }
      throw lastError;
    }
  }

  throw (
    lastError ??
    new AiServiceError("AI_SERVICE_UNREACHABLE", "AI service call failed.", 503, true)
  );
}

/**
 * Backend -> External FastAPI AI/ML Service client.
 * Existing v1 contract: POST /internal/v1/evidence-extractions.
 * Never logs transcripts, job descriptions, API keys, or raw candidate content.
 */
export async function evaluateEvidenceWithAi(
  input: AiEvidenceExtractionRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiEvidenceExtractionResponse> {
  return postToAiService({
    path: "/internal/v1/evidence-extractions",
    requestSchema: aiEvidenceExtractionRequestSchema,
    responseSchema: aiEvidenceExtractionResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Adaptive single-turn interview question generation.
 * Calls POST /internal/v1/interview/next-question on the AI/ML FastAPI service.
 */
export async function generateNextQuestionWithAi(
  input: AiNextQuestionRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiNextQuestionResponse> {
  return postToAiService({
    path: "/internal/v1/interview/next-question",
    requestSchema: aiNextQuestionRequestSchema,
    responseSchema: aiNextQuestionResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * AI/ML-driven session-level interview report generation.
 * Calls POST /internal/v1/interview/reports on the AI/ML FastAPI service.
 */
export async function generateSessionReportWithAi(
  input: AiSessionReportRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiSessionReportResponse> {
  return postToAiService({
    path: "/internal/v1/interview/reports",
    requestSchema: aiSessionReportRequestSchema,
    responseSchema: aiSessionReportResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * AI/ML-driven Personalized Learning Path generation based on actual interview evaluations.
 * Calls POST /internal/ai/v1/learning-path/generate on the AI/ML FastAPI service.
 * Rejects deterministic_fallback responses per ADR-015.
 */
export async function generateLearningPathWithAi(
  input: AiLearningPathGenerateRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiLearningPathGenerateResponse> {
  const result = await postToAiService({
    path: "/internal/ai/v1/learning-path/generate",
    requestSchema: aiLearningPathGenerateRequestSchema,
    responseSchema: aiLearningPathGenerateResponseSchema,
    input,
    metadata,
    options
  });

  if (result.source === "deterministic_fallback") {
    throw new AiServiceError(
      "AI_SERVICE_INVALID_RESPONSE",
      "AI service returned a static fallback learning path instead of an LLM-generated path.",
      502,
      true
    );
  }

  if (result.modules.length < 1 || result.modules.length > input.max_modules) {
    throw new AiServiceError(
      "AI_SERVICE_INVALID_RESPONSE",
      `AI service returned ${result.modules.length} modules, outside allowed range 1..${input.max_modules}.`,
      502,
      false
    );
  }

  const validDimSet = new Set<string>(CANONICAL_LEARNING_PATH_DIMENSIONS);
  const normalizeDim = (d: string) => {
    const low = d.trim().toLowerCase();
    return low === "clarity" ? "communication_clarity" : low;
  };

  for (const dim of result.focus_dimensions) {
    if (!validDimSet.has(normalizeDim(dim))) {
      throw new AiServiceError(
        "AI_SERVICE_INVALID_RESPONSE",
        `AI service returned unsupported focus dimension '${dim}'.`,
        502,
        false
      );
    }
  }

  for (const mod of result.modules) {
    if (!validDimSet.has(normalizeDim(mod.target_dimension))) {
      throw new AiServiceError(
        "AI_SERVICE_INVALID_RESPONSE",
        `AI service returned unsupported module target_dimension '${mod.target_dimension}'.`,
        502,
        false
      );
    }
    for (const item of mod.test_items) {
      if (item.test_type === "multiple_choice" || item.test_type === "error_spotting") {
        if (item.options.length < 2) {
          throw new AiServiceError(
            "AI_SERVICE_INVALID_RESPONSE",
            `AI service returned ${item.test_type} item '${item.item_id}' with fewer than 2 options.`,
            502,
            false
          );
        }
        if (!input.redact_answer_keys) {
          const optionIds = new Set(item.options.map((o) => o.option_id));
          if (!item.correct_option_id || !optionIds.has(item.correct_option_id)) {
            throw new AiServiceError(
              "AI_SERVICE_INVALID_RESPONSE",
              `AI service returned ${item.test_type} item '${item.item_id}' without a valid correct_option_id.`,
              502,
              false
            );
          }
        }
      } else if (item.test_type === "star_scenario" && item.expected_elements.length === 0) {
        throw new AiServiceError(
          "AI_SERVICE_INVALID_RESPONSE",
          `AI service returned star_scenario item '${item.item_id}' without expected_elements.`,
          502,
          false
        );
      }
    }
  }

  return result;
}

/**
 * AI/ML-driven Personalized Learning Path module test grading.
 * Calls POST /internal/ai/v1/learning-path/grade-test on the AI/ML FastAPI service.
 */
export async function gradeLearningPathTestWithAi(
  input: AiLearningPathGradeRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiLearningPathGradeResponse> {
  return postToAiService({
    path: "/internal/ai/v1/learning-path/grade-test",
    requestSchema: aiLearningPathGradeRequestSchema,
    responseSchema: aiLearningPathGradeResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Derived coaching artifact: structured session/answer review.
 * Calls POST /internal/ai/v1/coaching/review. Never alters official score-of-record.
 */
export async function requestCoachingReviewWithAi(
  input: AiCoachingReviewRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiCoachingReviewResponse> {
  return postToAiService({
    path: "/internal/ai/v1/coaching/review",
    requestSchema: aiCoachingReviewRequestSchema,
    responseSchema: aiCoachingReviewResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Derived coaching artifact: grounded summary (brief | detailed | bullet_points).
 * Calls POST /internal/ai/v1/coaching/summary. Never alters official score-of-record.
 */
export async function requestCoachingSummaryWithAi(
  input: AiCoachingSummaryRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiCoachingSummaryResponse> {
  return postToAiService({
    path: "/internal/ai/v1/coaching/summary",
    requestSchema: aiCoachingSummaryRequestSchema,
    responseSchema: aiCoachingSummaryResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Derived coaching artifact: per-turn instructor diagnostics and guidance.
 * Calls POST /internal/ai/v1/coaching/instructor. Never alters official score-of-record.
 */
export async function requestCoachingInstructorWithAi(
  input: AiCoachingInstructorRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiCoachingInstructorResponse> {
  return postToAiService({
    path: "/internal/ai/v1/coaching/instructor",
    requestSchema: aiCoachingInstructorRequestSchema,
    responseSchema: aiCoachingInstructorResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Longitudinal interview progress tracking analysis built strictly from BE-verified records.
 * Calls POST /internal/ai/v1/tracking/analyze.
 */
export async function analyzeTrackingWithAi(
  input: AiTrackingAnalyzeRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiTrackingAnalyzeResponse> {
  return postToAiService({
    path: "/internal/ai/v1/tracking/analyze",
    requestSchema: aiTrackingAnalyzeRequestSchema,
    responseSchema: aiTrackingAnalyzeResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Provisional realtime live-feedback cue during an active interview turn.
 * Calls POST /internal/ai/v1/assessment/realtime with bounded timeout and zero retries.
 * Strictly transient/provisional: callers MUST NOT overwrite canonical scores or reports.
 */
export async function assessRealtimeWithAi(
  input: AiRealtimeAssessmentRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiRealtimeAssessmentResponse> {
  return postToAiService({
    path: "/internal/ai/v1/assessment/realtime",
    requestSchema: aiRealtimeAssessmentRequestSchema,
    responseSchema: aiRealtimeAssessmentResponseSchema,
    input,
    metadata,
    options: {
      timeoutMs: Math.min(env.AI_SERVICE_TIMEOUT_MS, 10_000),
      maxRetries: 0,
      ...options
    }
  });
}

export const aiSpeechSttResponseSchema = z.object({
  transcript: z.string(),
  language: z.enum(["id", "en"]),
  provider: z.string(),
  model: z.string(),
  duration_seconds: z.number().nullable().optional(),
  confidence: z.number().nullable().optional()
});

export type AiSpeechSttResponse = z.infer<typeof aiSpeechSttResponseSchema>;

function resolveAiConfig(options: AiServiceClientOptions = {}) {
  const baseUrl = (
    options.baseUrl !== undefined ? options.baseUrl : (process.env.AI_SERVICE_BASE_URL ?? "")
  ).trim();
  const apiKey = (
    options.apiKey !== undefined ? options.apiKey : (process.env.AI_SERVICE_API_KEY ?? "")
  ).trim();
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!baseUrl || !apiKey) {
    throw new AiServiceError(
      "AI_SERVICE_NOT_CONFIGURED",
      !baseUrl && !apiKey
        ? "AI_SERVICE_BASE_URL and AI_SERVICE_API_KEY are not configured."
        : !baseUrl
          ? "AI_SERVICE_BASE_URL is not configured."
          : "AI_SERVICE_API_KEY is not configured.",
      503,
      false
    );
  }

  return { baseUrl, apiKey, fetchImpl };
}

/**
 * Synthesize AI text into MP3 bytes via POST /internal/ai/v1/speech/tts.
 * Never logs text or audio bytes.
 */
export async function synthesizeSpeechWithAi(
  input: { text: string; language: "id" | "en"; rate?: number },
  metadata: { requestId: string },
  options: AiServiceClientOptions = {}
): Promise<{
  audio: ArrayBuffer;
  contentType: string;
  provider: string | null;
  voice: string | null;
}> {
  const { baseUrl, apiKey, fetchImpl } = resolveAiConfig(options);
  const timeoutMs = options.timeoutMs ?? Math.min(env.AI_SERVICE_TIMEOUT_MS, 25_000);

  let url: URL;
  try {
    url = new URL("/internal/ai/v1/speech/tts", baseUrl);
  } catch {
    throw new AiServiceError("AI_SERVICE_NOT_CONFIGURED", "AI_SERVICE_BASE_URL is not a valid URL.", 503, false);
  }

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
        "X-Internal-API-Key": apiKey,
        Authorization: `Bearer ${apiKey}`,
        "X-Request-Id": metadata.requestId
      },
      body: JSON.stringify({
        text: input.text,
        language: input.language,
        ...(input.rate !== undefined ? { rate: input.rate } : {})
      }),
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    const isTimeout =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new AiServiceError(
      isTimeout ? "AI_SERVICE_TIMEOUT" : "AI_SERVICE_UNREACHABLE",
      isTimeout ? "AI speech synthesis timed out." : "AI speech service is unreachable.",
      503,
      true
    );
  }

  if (!response.ok) {
    throw new AiServiceError(
      "AI_SERVICE_HTTP_ERROR",
      `AI speech synthesis returned HTTP ${response.status}.`,
      response.status,
      isTransientHttpStatus(response.status)
    );
  }

  const audio = await response.arrayBuffer();
  if (audio.byteLength === 0) {
    throw new AiServiceError(
      "AI_SERVICE_INVALID_RESPONSE",
      "AI speech synthesis returned empty audio.",
      502,
      false
    );
  }

  return {
    audio,
    contentType: response.headers.get("content-type") || "audio/mpeg",
    provider: response.headers.get("x-tts-provider"),
    voice: response.headers.get("x-tts-voice")
  };
}

/**
 * Transcribe user audio via POST /internal/ai/v1/speech/stt without storing audio.
 * Never logs raw audio or transcript text.
 */
export async function transcribeSpeechWithAi(
  input: { audio: Blob; filename: string; contentType: string; language: "id" | "en" },
  metadata: { requestId: string },
  options: AiServiceClientOptions = {}
): Promise<AiSpeechSttResponse> {
  const { baseUrl, apiKey, fetchImpl } = resolveAiConfig(options);
  const timeoutMs = options.timeoutMs ?? Math.min(env.AI_SERVICE_TIMEOUT_MS, 35_000);

  let url: URL;
  try {
    url = new URL("/internal/ai/v1/speech/stt", baseUrl);
  } catch {
    throw new AiServiceError("AI_SERVICE_NOT_CONFIGURED", "AI_SERVICE_BASE_URL is not a valid URL.", 503, false);
  }

  const formData = new FormData();
  const audioBuffer = await input.audio.arrayBuffer();
  formData.append("file", new Blob([audioBuffer], { type: input.contentType }), input.filename);
  formData.append("language", input.language);

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "X-Internal-API-Key": apiKey,
        Authorization: `Bearer ${apiKey}`,
        "X-Request-Id": metadata.requestId
      },
      body: formData,
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    const isTimeout =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new AiServiceError(
      isTimeout ? "AI_SERVICE_TIMEOUT" : "AI_SERVICE_UNREACHABLE",
      isTimeout ? "AI speech transcription timed out." : "AI speech service is unreachable.",
      503,
      true
    );
  }

  if (!response.ok) {
    throw new AiServiceError(
      "AI_SERVICE_HTTP_ERROR",
      `AI speech transcription returned HTTP ${response.status}.`,
      response.status,
      isTransientHttpStatus(response.status)
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new AiServiceError(
      "AI_SERVICE_INVALID_RESPONSE",
      "AI speech transcription returned invalid JSON.",
      502,
      false
    );
  }

  const parsed = aiSpeechSttResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new AiServiceError(
      "AI_SERVICE_INVALID_RESPONSE",
      "AI speech transcription response did not match contract.",
      502,
      false
    );
  }

  return parsed.data;
}
