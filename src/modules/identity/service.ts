import { AppError } from "../../lib/errors.js";
import { logger } from "../../observability/logger.js";
import type { DbClient } from "../../db/client.js";
import { db } from "../../db/client.js";
import { getRoutingState } from "../../services/routing-state.js";
import { writeAuditLog } from "../../services/audit.js";
import {
  findProfileByUserId,
  upsertProfile,
  type ProfilePatchDb,
  type ProfileRow
} from "./repository.js";
import type { OnboardingPatchInput, ProfileFieldsInput } from "./schemas.js";

export function formatProfile(row: ProfileRow | undefined, userId: string) {
  return {
    user_id: userId,
    user_category: row?.userCategory ?? null,
    experience_level: row?.experienceLevel ?? null,
    education_context: row?.educationContext ?? null,
    major: row?.major ?? null,
    work_experience: row?.workExperience ?? null,
    organization_experience: row?.organizationExperience ?? null,
    project_experience: row?.projectExperience ?? null,
    highlighted_skills: row?.highlightedSkills ?? [],
    field_of_interest: row?.fieldOfInterest ?? [],
    target_role: row?.targetRole ?? null,
    career_goals: row?.careerGoals ?? null,
    preferred_locale: row?.preferredLocale ?? "id-ID",
    location: row?.location ?? null,
    onboarding_step: row?.onboardingStep ?? null,
    onboarding_completed_at: row?.onboardingCompletedAt?.toISOString() ?? null,
    preparation_completed_at: row?.preparationCompletedAt?.toISOString() ?? null,
    updated_at: row?.updatedAt.toISOString() ?? null
  };
}

function toPatch(input: ProfileFieldsInput): ProfilePatchDb {
  const patch: ProfilePatchDb = {};
  if (input.user_category !== undefined) patch.userCategory = input.user_category;
  if (input.experience_level !== undefined) patch.experienceLevel = input.experience_level;
  if (input.education_context !== undefined) patch.educationContext = input.education_context;
  if (input.major !== undefined) patch.major = input.major;
  if (input.work_experience !== undefined) patch.workExperience = input.work_experience;
  if (input.organization_experience !== undefined) {
    patch.organizationExperience = input.organization_experience;
  }
  if (input.project_experience !== undefined) patch.projectExperience = input.project_experience;
  if (input.highlighted_skills !== undefined) patch.highlightedSkills = input.highlighted_skills;
  if (input.field_of_interest !== undefined) patch.fieldOfInterest = input.field_of_interest;
  if (input.target_role !== undefined) patch.targetRole = input.target_role;
  if (input.career_goals !== undefined) patch.careerGoals = input.career_goals;
  if (input.preferred_locale !== undefined) patch.preferredLocale = input.preferred_locale;
  if (input.location !== undefined) patch.location = input.location;
  if (input.onboarding_step !== undefined) patch.onboardingStep = input.onboarding_step;
  return patch;
}

export async function updateProfile(
  userId: string,
  input: ProfileFieldsInput,
  client: DbClient = db
) {
  const row = await upsertProfile(userId, toPatch(input), client);
  return row;
}

export async function updateOnboarding(
  userId: string,
  input: OnboardingPatchInput,
  context: { requestId: string; actorRole: string }
) {
  return db.transaction(async (tx) => {
    const existing = await findProfileByUserId(userId, tx);
    const patch = toPatch(input);
    const merged = {
      userCategory: patch.userCategory !== undefined ? patch.userCategory : (existing?.userCategory ?? null),
      experienceLevel:
        patch.experienceLevel !== undefined ? patch.experienceLevel : (existing?.experienceLevel ?? null),
      careerGoals: patch.careerGoals !== undefined ? patch.careerGoals : (existing?.careerGoals ?? null)
    };

    if (input.complete) {
      const missing: string[] = [];
      if (!merged.userCategory) missing.push("user_category");
      if (!merged.experienceLevel) missing.push("experience_level");
      if (missing.length > 0) {
        throw new AppError("ONBOARDING_INCOMPLETE", 400, "Onboarding is missing required answers.", {
          details: { missing_fields: missing }
        });
      }
      patch.onboardingCompletedAt = existing?.onboardingCompletedAt ?? new Date();
    }

    const row = await upsertProfile(userId, patch, tx);

    if (input.complete && !existing?.onboardingCompletedAt) {
      await writeAuditLog(
        {
          actorUserId: userId,
          actorRole: context.actorRole,
          action: "onboarding.completed",
          entityType: "user_profile",
          entityId: row.id,
          requestId: context.requestId
        },
        tx
      );
      logger.info("Onboarding completed", { user_id: userId, request_id: context.requestId });
    }

    return row;
  });
}

export async function getProfileView(userId: string) {
  const [row, routing] = await Promise.all([findProfileByUserId(userId), getRoutingState(userId)]);
  return {
    profile: formatProfile(row, userId),
    routing
  };
}
