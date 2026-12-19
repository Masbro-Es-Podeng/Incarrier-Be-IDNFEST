import { db } from "../../db/client.js";
import { AppError } from "../../lib/errors.js";
import { recordActivity } from "../../services/activity.js";
import { writeAuditLog } from "../../services/audit.js";
import {
  clearDefaultTargetsForUser,
  deleteTargetByIdForUser,
  findTargetByIdForUser,
  insertTarget,
  listTargetsByUser,
  updateTargetByIdForUser,
  type InterviewTargetRow
} from "./repository.js";
import type { CreateInterviewTargetInput, UpdateInterviewTargetInput } from "./schemas.js";

export function formatInterviewTarget(row: InterviewTargetRow) {
  return {
    id: row.id,
    user_id: row.userId,
    target_role: row.targetRole,
    company_name: row.companyName,
    job_description: row.jobDescription,
    experience_level: row.experienceLevel,
    interview_language: row.interviewLanguage,
    interview_type: row.interviewType,
    additional_context: row.additionalContext,
    is_default: row.isDefault,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString()
  };
}

export async function listInterviewTargets(userId: string) {
  const rows = await listTargetsByUser(userId);
  return {
    targets: rows.map(formatInterviewTarget),
    total: rows.length
  };
}

export async function getInterviewTarget(userId: string, targetId: string) {
  const row = await findTargetByIdForUser(userId, targetId);
  if (!row) {
    throw new AppError("TARGET_NOT_FOUND", 404, "Interview target was not found.");
  }
  return formatInterviewTarget(row);
}

export async function createInterviewTarget(
  userId: string,
  input: CreateInterviewTargetInput,
  context: { requestId: string; actorRole: string }
) {
  const created = await db.transaction(async (tx) => {
    if (input.is_default) {
      await clearDefaultTargetsForUser(userId, tx);
    }

    const row = await insertTarget(
      {
        userId,
        targetRole: input.target_role,
        companyName: input.company_name ?? null,
        jobDescription: input.job_description ?? null,
        experienceLevel: input.experience_level,
        interviewLanguage: input.interview_language,
        interviewType: input.interview_type,
        additionalContext: input.additional_context ?? null,
        isDefault: input.is_default
      },
      tx
    );

    await writeAuditLog(
      {
        actorUserId: userId,
        actorRole: context.actorRole,
        action: "interview_target.created",
        entityType: "interview_target",
        entityId: row.id,
        metadata: {
          target_role: row.targetRole,
          interview_type: row.interviewType
        },
        requestId: context.requestId
      },
      tx
    );
    await recordActivity(userId, tx);

    return row;
  });

  return formatInterviewTarget(created);
}

export async function updateInterviewTarget(
  userId: string,
  targetId: string,
  input: UpdateInterviewTargetInput,
  context: { requestId: string; actorRole: string }
) {
  const updated = await db.transaction(async (tx) => {
    const existing = await findTargetByIdForUser(userId, targetId, tx);
    if (!existing) {
      throw new AppError("TARGET_NOT_FOUND", 404, "Interview target was not found.");
    }

    if (input.is_default) {
      await clearDefaultTargetsForUser(userId, tx);
    }

    const row = await updateTargetByIdForUser(
      userId,
      targetId,
      {
        targetRole: input.target_role ?? existing.targetRole,
        companyName: input.company_name !== undefined ? input.company_name : existing.companyName,
        jobDescription:
          input.job_description !== undefined ? input.job_description : existing.jobDescription,
        experienceLevel: input.experience_level ?? existing.experienceLevel,
        interviewLanguage: input.interview_language ?? existing.interviewLanguage,
        interviewType: input.interview_type ?? existing.interviewType,
        additionalContext:
          input.additional_context !== undefined
            ? input.additional_context
            : existing.additionalContext,
        isDefault: input.is_default ?? existing.isDefault,
        updatedAt: new Date()
      },
      tx
    );

    if (!row) {
      throw new AppError("TARGET_NOT_FOUND", 404, "Interview target was not found.");
    }

    await writeAuditLog(
      {
        actorUserId: userId,
        actorRole: context.actorRole,
        action: "interview_target.updated",
        entityType: "interview_target",
        entityId: row.id,
        metadata: { fields: Object.keys(input) },
        requestId: context.requestId
      },
      tx
    );

    return row;
  });

  return formatInterviewTarget(updated);
}

export async function deleteInterviewTarget(
  userId: string,
  targetId: string,
  context: { requestId: string; actorRole: string }
) {
  const deleted = await db.transaction(async (tx) => {
    const ok = await deleteTargetByIdForUser(userId, targetId, tx);
    if (!ok) {
      throw new AppError("TARGET_NOT_FOUND", 404, "Interview target was not found.");
    }

    await writeAuditLog(
      {
        actorUserId: userId,
        actorRole: context.actorRole,
        action: "interview_target.deleted",
        entityType: "interview_target",
        entityId: targetId,
        requestId: context.requestId
      },
      tx
    );

    return true;
  });

  return {
    deleted,
    id: targetId,
    deleted_at: new Date().toISOString()
  };
}
