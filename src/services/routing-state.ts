import { and, desc, eq } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { riasecAttempts } from "../db/schema/riasec.js";
import { userProfiles } from "../db/schema/profile.js";

export type RoutingStep = "onboarding" | "riasec" | "preparation" | "dashboard";

export type RoutingState = {
  onboarding_done: boolean;
  riasec_done: boolean;
  preparation_done: boolean;
  next_step: RoutingStep;
};

export async function getRoutingState(
  userId: string,
  client: DbClient = db
): Promise<RoutingState> {
  const [profile] = await client
    .select({
      onboardingCompletedAt: userProfiles.onboardingCompletedAt,
      preparationCompletedAt: userProfiles.preparationCompletedAt
    })
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);

  const [riasec] = await client
    .select({ id: riasecAttempts.id })
    .from(riasecAttempts)
    .where(and(eq(riasecAttempts.userId, userId), eq(riasecAttempts.status, "submitted")))
    .orderBy(desc(riasecAttempts.submittedAt))
    .limit(1);

  const onboardingDone = Boolean(profile?.onboardingCompletedAt);
  const riasecDone = Boolean(riasec);
  const preparationDone = Boolean(profile?.preparationCompletedAt);

  const nextStep: RoutingStep = !onboardingDone
    ? "onboarding"
    : !riasecDone
      ? "riasec"
      : !preparationDone
        ? "preparation"
        : "dashboard";

  return {
    onboarding_done: onboardingDone,
    riasec_done: riasecDone,
    preparation_done: preparationDone,
    next_step: nextStep
  };
}
