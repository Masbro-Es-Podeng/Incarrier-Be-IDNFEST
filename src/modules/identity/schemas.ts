import { z } from "zod";

export const userCategorySchema = z.enum([
  "fresh_graduate",
  "job_seeker",
  "beginner_no_experience",
  "other"
]);

export const experienceLevelSchema = z.enum([
  "none",
  "beginner",
  "intermediate",
  "advanced"
]);

export const supportedLocaleSchema = z.enum(["id-ID", "en-US"], {
  errorMap: () => ({
    message: "Unsupported locale. Supported locales are 'id-ID' and 'en-US'."
  })
});

const localeSchema = supportedLocaleSchema;

export const profileFieldsSchema = z
  .object({
    user_category: userCategorySchema.nullable().optional(),
    experience_level: experienceLevelSchema.nullable().optional(),
    education_context: z.string().trim().max(500).nullable().optional(),
    major: z.string().trim().max(150).nullable().optional(),
    work_experience: z.string().trim().max(4000).nullable().optional(),
    organization_experience: z.string().trim().max(4000).nullable().optional(),
    project_experience: z.string().trim().max(4000).nullable().optional(),
    highlighted_skills: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
    field_of_interest: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    target_role: z.string().trim().max(150).nullable().optional(),
    career_goals: z.string().trim().max(1000).nullable().optional(),
    preferred_locale: localeSchema.optional(),
    location: z.string().trim().max(120).nullable().optional(),
    onboarding_step: z.string().trim().max(60).nullable().optional()
  })
  .strict();

export const onboardingPatchSchema = profileFieldsSchema
  .extend({
    complete: z.boolean().optional()
  })
  .strict();

export const profilePatchSchema = profileFieldsSchema.strict();

export type ProfileFieldsInput = z.infer<typeof profileFieldsSchema>;
export type OnboardingPatchInput = z.infer<typeof onboardingPatchSchema>;
