import { db, type DbClient } from "../db/client.js";
import { auditLogs, contentRevisions } from "../db/schema/governance.js";

export type AuditInput = {
  actorUserId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  requestId?: string | null;
};

export async function writeAuditLog(input: AuditInput, client: DbClient = db): Promise<void> {
  await client.insert(auditLogs).values({
    actorUserId: input.actorUserId ?? null,
    actorRole: input.actorRole ?? null,
    action: input.action,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    metadataJson: input.metadata ?? {},
    requestId: input.requestId ?? null
  });
}

export type ContentRevisionInput = {
  entityType: string;
  entityId: string;
  version?: string | null;
  action: string;
  statusFrom?: string | null;
  statusTo?: string | null;
  editorUserId?: string | null;
  reviewerUserId?: string | null;
  source?: string | null;
  reason?: string | null;
  changedFields?: Record<string, unknown>;
};

export async function writeContentRevision(
  input: ContentRevisionInput,
  client: DbClient = db
): Promise<void> {
  await client.insert(contentRevisions).values({
    entityType: input.entityType,
    entityId: input.entityId,
    version: input.version ?? null,
    action: input.action,
    statusFrom: input.statusFrom ?? null,
    statusTo: input.statusTo ?? null,
    editorUserId: input.editorUserId ?? null,
    reviewerUserId: input.reviewerUserId ?? null,
    source: input.source ?? null,
    reason: input.reason ?? null,
    changedFieldsJson: input.changedFields ?? {}
  });
}
