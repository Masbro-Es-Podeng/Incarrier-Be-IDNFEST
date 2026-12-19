import { eq } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { interviewSessions, interviewTargets } from "../db/schema/interview.js";
import { userProfiles } from "../db/schema/profile.js";

export type RoutingStep = "onboarding" | "dashboard";

export type RoutingState = {
  onboarding_done: boolean;
  has_interview_target: boolean;
  has_interview_session: boolean;
  next_step: RoutingStep;
};

/**
 * Product-aligned routing state for INKARIER (Interview Preparation Platform).
 * RIASEC assessment and career preparation runs are NO LONGER prerequisites.
 */
export async function getRoutingState(
  userId: string,
  client: DbClient = db
): Promise<RoutingState> {
  const [profileRows, targetRows, sessionRows] = await Promise.all([
    client
      .select({ onboardingCompletedAt: userProfiles.onboardingCompletedAt })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1),
    client
      .select({ id: interviewTargets.id })
      .from(interviewTargets)
      .where(eq(interviewTargets.userId, userId))
      .limit(1),
    client
      .select({ id: interviewSessions.id })
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, userId))
      .limit(1)
  ]);

  const onboardingDone = Boolean(profileRows[0]?.onboardingCompletedAt);
  const hasInterviewTarget = targetRows.length > 0;
  const hasInterviewSession = sessionRows.length > 0;

  return {
    onboarding_done: onboardingDone,
    has_interview_target: hasInterviewTarget,
    has_interview_session: hasInterviewSession,
    next_step: onboardingDone ? "dashboard" : "onboarding"
  };
}
