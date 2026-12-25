import { z } from "zod";
import { experienceLevelSchema, supportedLocaleSchema } from "../identity/schemas.js";

export const interviewTypeSchema = z.enum([
  "general",
  "hr",
  "behavioral",
  "technical",
  "case_study",
  "mixed"
]);

export const createInterviewTargetSchema = z
  .object({
    target_role: z.string().trim().min(1).max(160),
    company_name: z.string().trim().max(160).nullable().optional(),
    job_description: z.string().trim().max(10000).nullable().optional(),
    experience_level: experienceLevelSchema.default("beginner"),
    interview_language: supportedLocaleSchema.default("id-ID"),
    interview_type: interviewTypeSchema.default("general"),
    additional_context: z.string().trim().max(4000).nullable().optional(),
    is_default: z.boolean().default(false)
  })
  .strict();

export const updateInterviewTargetSchema = z
  .object({
    target_role: z.string().trim().min(1).max(160).optional(),
    company_name: z.string().trim().max(160).nullable().optional(),
    job_description: z.string().trim().max(10000).nullable().optional(),
    experience_level: experienceLevelSchema.optional(),
    interview_language: supportedLocaleSchema.optional(),
    interview_type: interviewTypeSchema.optional(),
    additional_context: z.string().trim().max(4000).nullable().optional(),
    is_default: z.boolean().optional()
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided."
  });

export type CreateInterviewTargetInput = z.infer<typeof createInterviewTargetSchema>;
export type UpdateInterviewTargetInput = z.infer<typeof updateInterviewTargetSchema>;
