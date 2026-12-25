import { z } from "zod";

export const generateLearningPathSchema = z
  .object({
    target_id: z.string().uuid().optional(),
    session_id: z.string().uuid().optional(),
    max_modules: z.number().int().min(1).max(3).default(3),
    questions_per_module: z.number().int().min(1).max(5).default(3)
  })
  .strict();

export const moduleTestSubmissionItemSchema = z
  .object({
    item_id: z.string().trim().min(1).max(128),
    selected_option_id: z.string().trim().min(1).max(64).nullable().optional(),
    answer_text: z.string().trim().max(12000).nullable().optional(),
    time_spent_seconds: z.number().min(0).max(7200).nullable().optional()
  })
  .strict()
  .refine(
    (item) =>
      Boolean(item.selected_option_id && item.selected_option_id.length > 0) ||
      Boolean(item.answer_text && item.answer_text.length > 0),
    {
      message: "Each submission must provide selected_option_id or answer_text."
    }
  );

export const submitModuleAttemptSchema = z
  .object({
    submissions: z.array(moduleTestSubmissionItemSchema).min(1).max(20)
  })
  .strict();

export type GenerateLearningPathInput = z.infer<typeof generateLearningPathSchema>;
export type SubmitModuleAttemptInput = z.infer<typeof submitModuleAttemptSchema>;
