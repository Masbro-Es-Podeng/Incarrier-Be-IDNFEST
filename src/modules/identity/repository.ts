import { eq } from "drizzle-orm";
import { db, type DbClient } from "../../db/client.js";
import { userProfiles } from "../../db/schema/profile.js";
import type { userCategoryEnum, experienceLevelEnum } from "../../db/schema/enums.js";

export type ProfileRow = typeof userProfiles.$inferSelect;

export async function findProfileByUserId(
  userId: string,
  client: DbClient = db
): Promise<ProfileRow | undefined> {
  const [row] = await client
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  return row;
}

export type ProfilePatchDb = {
  userCategory?: (typeof userCategoryEnum.enumValues)[number] | null;
  experienceLevel?: (typeof experienceLevelEnum.enumValues)[number] | null;
  educationContext?: string | null;
  major?: string | null;
  workExperience?: string | null;
  organizationExperience?: string | null;
  projectExperience?: string | null;
  highlightedSkills?: string[];
  fieldOfInterest?: string[];
  targetRole?: string | null;
  careerGoals?: string | null;
  preferredLocale?: string;
  location?: string | null;
  onboardingStep?: string | null;
  onboardingCompletedAt?: Date | null;
  preparationCompletedAt?: Date | null;
};

export async function upsertProfile(
  userId: string,
  patch: ProfilePatchDb,
  client: DbClient = db
): Promise<ProfileRow> {
  const existing = await findProfileByUserId(userId, client);
  const now = new Date();

  if (!existing) {
    const [row] = await client
      .insert(userProfiles)
      .values({
        userId,
        userCategory: patch.userCategory ?? null,
        experienceLevel: patch.experienceLevel ?? null,
        educationContext: patch.educationContext ?? null,
        major: patch.major ?? null,
        workExperience: patch.workExperience ?? null,
        organizationExperience: patch.organizationExperience ?? null,
        projectExperience: patch.projectExperience ?? null,
        highlightedSkills: patch.highlightedSkills ?? [],
        fieldOfInterest: patch.fieldOfInterest ?? [],
        targetRole: patch.targetRole ?? null,
        careerGoals: patch.careerGoals ?? null,
        preferredLocale: patch.preferredLocale ?? "id-ID",
        location: patch.location ?? null,
        onboardingStep: patch.onboardingStep ?? null,
        onboardingCompletedAt: patch.onboardingCompletedAt ?? null,
        preparationCompletedAt: patch.preparationCompletedAt ?? null,
        updatedAt: now
      })
      .returning();
    if (!row) throw new Error("Failed to create user profile.");
    return row;
  }

  const update: Partial<typeof userProfiles.$inferInsert> = { updatedAt: now };
  if (patch.userCategory !== undefined) update.userCategory = patch.userCategory;
  if (patch.experienceLevel !== undefined) update.experienceLevel = patch.experienceLevel;
  if (patch.educationContext !== undefined) update.educationContext = patch.educationContext;
  if (patch.major !== undefined) update.major = patch.major;
  if (patch.workExperience !== undefined) update.workExperience = patch.workExperience;
  if (patch.organizationExperience !== undefined) {
    update.organizationExperience = patch.organizationExperience;
  }
  if (patch.projectExperience !== undefined) update.projectExperience = patch.projectExperience;
  if (patch.highlightedSkills !== undefined) update.highlightedSkills = patch.highlightedSkills;
  if (patch.fieldOfInterest !== undefined) update.fieldOfInterest = patch.fieldOfInterest;
  if (patch.targetRole !== undefined) update.targetRole = patch.targetRole;
  if (patch.careerGoals !== undefined) update.careerGoals = patch.careerGoals;
  if (patch.preferredLocale !== undefined) update.preferredLocale = patch.preferredLocale;
  if (patch.location !== undefined) update.location = patch.location;
  if (patch.onboardingStep !== undefined) update.onboardingStep = patch.onboardingStep;
  if (patch.onboardingCompletedAt !== undefined) {
    update.onboardingCompletedAt = patch.onboardingCompletedAt;
  }
  if (patch.preparationCompletedAt !== undefined) {
    update.preparationCompletedAt = patch.preparationCompletedAt;
  }

  const [row] = await client
    .update(userProfiles)
    .set(update)
    .where(eq(userProfiles.userId, userId))
    .returning();
  if (!row) throw new Error("Failed to update user profile.");
  return row;
}
