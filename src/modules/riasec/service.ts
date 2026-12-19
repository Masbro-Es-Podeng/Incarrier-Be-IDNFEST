import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, type DbClient } from "../../db/client.js";
import { riasecAttempts, riasecInstruments, riasecItems } from "../../db/schema/riasec.js";
import type { RiasecScoreRecord, RiasecTieIndicators } from "../../db/schema/riasec.js";
import { env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";
import { recordActivity } from "../../services/activity.js";
import { writeAuditLog } from "../../services/audit.js";
import { logger } from "../../observability/logger.js";
import {
  computeRiasecScores,
  EXPLORATORY_DISCLAIMER,
  RIASEC_DIMENSIONS,
  validateRiasecAnswers,
  type RiasecDimension,
  type RiasecItemInput
} from "./scorer.js";

export type InstrumentRow = typeof riasecInstruments.$inferSelect;
export type ItemRow = typeof riasecItems.$inferSelect;
export type AttemptRow = typeof riasecAttempts.$inferSelect;

export type ActiveInstrument = {
  instrument: InstrumentRow;
  items: ItemRow[];
};

export async function getActiveInstrument(client: DbClient = db): Promise<ActiveInstrument> {
  const eligibleStatuses = env.isProduction
    ? (["approved"] as const)
    : (["test_fixture", "approved", "pending_approval"] as const);

  const instruments = await client
    .select()
    .from(riasecInstruments)
    .where(inArray(riasecInstruments.status, [...eligibleStatuses]))
    .orderBy(desc(riasecInstruments.createdAt));

  const preference = env.isProduction
    ? ["approved"]
    : ["test_fixture", "approved", "pending_approval"];
  instruments.sort((a, b) => preference.indexOf(a.status) - preference.indexOf(b.status));

  for (const instrument of instruments) {
    const items = await client
      .select()
      .from(riasecItems)
      .where(and(eq(riasecItems.instrumentVersion, instrument.version), eq(riasecItems.active, true)))
      .orderBy(asc(riasecItems.itemOrder));
    if (items.length > 0 && items.length === instrument.expectedItemCount) {
      return { instrument, items };
    }
  }

  throw new AppError(
    "RIASEC_INSTRUMENT_UNAVAILABLE",
    503,
    env.isProduction
      ? "No approved RIASEC instrument is available. The instrument requires approval (OD-08)."
      : "No usable RIASEC instrument is available. Run 'npm run db:seed:fixture' for local/test content."
  );
}

export async function findActiveAttempt(
  userId: string,
  instrumentVersion: string,
  client: DbClient = db
): Promise<AttemptRow | undefined> {
  const [row] = await client
    .select()
    .from(riasecAttempts)
    .where(
      and(
        eq(riasecAttempts.userId, userId),
        eq(riasecAttempts.instrumentVersion, instrumentVersion),
        eq(riasecAttempts.status, "in_progress")
      )
    )
    .limit(1);
  return row;
}

export async function getOrCreateDraft(
  userId: string,
  instrument: ActiveInstrument,
  client: DbClient = db
): Promise<AttemptRow> {
  const existing = await findActiveAttempt(userId, instrument.instrument.version, client);
  if (existing) return existing;

  const attempts = await client
    .select({ attemptNumber: riasecAttempts.attemptNumber })
    .from(riasecAttempts)
    .where(
      and(
        eq(riasecAttempts.userId, userId),
        eq(riasecAttempts.instrumentVersion, instrument.instrument.version)
      )
    );
  const nextNumber = attempts.reduce((max, row) => Math.max(max, row.attemptNumber), 0) + 1;
  const now = new Date();
  const [created] = await client
    .insert(riasecAttempts)
    .values({
      userId,
      instrumentVersion: instrument.instrument.version,
      attemptNumber: nextNumber,
      status: "in_progress",
      answersJson: {},
      updatedAt: now
    })
    .returning();
  if (!created) throw new Error("Failed to create RIASEC draft.");
  return created;
}

export function formatAttemptSummary(row: AttemptRow) {
  return {
    id: row.id,
    instrument_version: row.instrumentVersion,
    attempt_number: row.attemptNumber,
    status: row.status,
    answered_count: Object.keys(row.answersJson ?? {}).length,
    top_code: row.topCode,
    tie_indicators: row.tieIndicatorsJson,
    started_at: row.startedAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    submitted_at: row.submittedAt?.toISOString() ?? null
  };
}

export function formatAttemptResult(row: AttemptRow, disclaimer?: string | null) {
  const scores = row.scoresJson;
  return {
    id: row.id,
    instrument_version: row.instrumentVersion,
    attempt_number: row.attemptNumber,
    status: row.status,
    exploratory: true,
    disclaimer: disclaimer ?? EXPLORATORY_DISCLAIMER,
    top_code: row.topCode,
    scores: scores
      ? Object.fromEntries(
          RIASEC_DIMENSIONS.map((dimension) => [
            dimension,
            scores[dimension] ?? { raw: 0, max_raw: 0, normalized: 0, item_count: 0 }
          ])
        )
      : null,
    tie_indicators: row.tieIndicatorsJson,
    started_at: row.startedAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    submitted_at: row.submittedAt?.toISOString() ?? null
  };
}

export function formatAttemptFull(row: AttemptRow) {
  return {
    ...formatAttemptSummary(row),
    answers: row.answersJson ?? {},
    scores: row.scoresJson ?? null
  };
}

export function toItemInputs(items: ItemRow[]): RiasecItemInput[] {
  return items.map((item) => ({
    id: item.id,
    itemOrder: item.itemOrder,
    dimension: item.dimension as RiasecDimension,
    reverseScored: item.reverseScored,
    active: item.active
  }));
}

export async function getLatestSubmittedAttempt(
  userId: string,
  client: DbClient = db
): Promise<AttemptRow | undefined> {
  const [row] = await client
    .select()
    .from(riasecAttempts)
    .where(and(eq(riasecAttempts.userId, userId), eq(riasecAttempts.status, "submitted")))
    .orderBy(desc(riasecAttempts.submittedAt))
    .limit(1);
  return row;
}

export async function saveDraftAnswers(
  userId: string,
  instrumentVersion: string,
  answers: Record<string, number>,
  client: DbClient = db
) {
  const instrument = await getActiveInstrument(client);
  if (instrument.instrument.version !== instrumentVersion) {
    throw new AppError(
      "INSTRUMENT_VERSION_MISMATCH",
      409,
      "The instrument version does not match the currently active version.",
      { details: { active_version: instrument.instrument.version } }
    );
  }
  const validIds = new Set(instrument.items.map((item) => item.id));
  const unknownIds = Object.keys(answers).filter((id) => !validIds.has(id));
  if (unknownIds.length > 0) {
    throw new AppError("VALIDATION_ERROR", 400, "Answers contain unknown item identifiers.", {
      details: { unknown_items: unknownIds.slice(0, 20) }
    });
  }

  const scale = { min: instrument.instrument.scaleMin, max: instrument.instrument.scaleMax };
  const { invalidEntries } = validateRiasecAnswers(toItemInputs(instrument.items), answers, scale, {
    requireComplete: false
  });
  if (invalidEntries.length > 0) {
    throw new AppError("VALIDATION_ERROR", 400, "Answers contain invalid scale values.", {
      details: { invalid_answers: invalidEntries.slice(0, 20), scale }
    });
  }

  const draft = await getOrCreateDraft(userId, instrument, client);
  const merged = { ...(draft.answersJson ?? {}), ...answers };
  const [updated] = await client
    .update(riasecAttempts)
    .set({ answersJson: merged, updatedAt: new Date() })
    .where(and(eq(riasecAttempts.id, draft.id), eq(riasecAttempts.userId, userId)))
    .returning();
  if (!updated) throw new Error("Failed to save RIASEC draft.");
  return { draft: updated, instrument };
}

export async function submitAttempt(
  userId: string,
  instrumentVersion: string,
  providedAnswers: Record<string, number> | undefined,
  context: { requestId: string; actorRole: string }
) {
  return db.transaction(async (tx) => {
    const instrument = await getActiveInstrument(tx);
    if (instrument.instrument.version !== instrumentVersion) {
      throw new AppError(
        "INSTRUMENT_VERSION_MISMATCH",
        409,
        "The instrument version does not match the currently active version.",
        { details: { active_version: instrument.instrument.version } }
      );
    }

    const draft = await findActiveAttempt(userId, instrumentVersion, tx);
    const answers = providedAnswers ?? draft?.answersJson ?? {};

    const validIds = new Set(instrument.items.map((item) => item.id));
    const unknownIds = Object.keys(answers).filter((id) => !validIds.has(id));
    if (unknownIds.length > 0) {
      throw new AppError("VALIDATION_ERROR", 400, "Answers contain unknown item identifiers.", {
        details: { unknown_items: unknownIds.slice(0, 20) }
      });
    }

    const scale = { min: instrument.instrument.scaleMin, max: instrument.instrument.scaleMax };
    const itemInputs = toItemInputs(instrument.items);
    const { missingItems, invalidEntries } = validateRiasecAnswers(itemInputs, answers, scale, {
      requireComplete: true
    });
    if (invalidEntries.length > 0) {
      throw new AppError("VALIDATION_ERROR", 400, "Answers contain invalid scale values.", {
        details: { invalid_answers: invalidEntries.slice(0, 20), scale }
      });
    }
    if (missingItems.length > 0) {
      throw new AppError("INCOMPLETE_ASSESSMENT", 400, "All active items must be answered.", {
        details: {
          answered_count: instrument.items.length - missingItems.length,
          total_items: instrument.items.length,
          missing_items: missingItems.map((item) => ({ id: item.id, item_order: item.itemOrder }))
        }
      });
    }

    const result = computeRiasecScores(itemInputs, answers, scale);
    const now = new Date();

    let attemptId: string;
    if (draft) {
      const [updated] = await tx
        .update(riasecAttempts)
        .set({
          status: "submitted",
          answersJson: answers,
          scoresJson: result.scores as Record<string, RiasecScoreRecord>,
          topCode: result.top_code,
          tieIndicatorsJson: result.tie_indicators as RiasecTieIndicators,
          submittedAt: now,
          updatedAt: now
        })
        .where(and(eq(riasecAttempts.id, draft.id), eq(riasecAttempts.userId, userId)))
        .returning();
      if (!updated) throw new Error("Failed to submit RIASEC attempt.");
      attemptId = updated.id;
    } else {
      const attempts = await tx
        .select({ attemptNumber: riasecAttempts.attemptNumber })
        .from(riasecAttempts)
        .where(
          and(
            eq(riasecAttempts.userId, userId),
            eq(riasecAttempts.instrumentVersion, instrumentVersion)
          )
        );
      const nextNumber = attempts.reduce((max, row) => Math.max(max, row.attemptNumber), 0) + 1;
      const [created] = await tx
        .insert(riasecAttempts)
        .values({
          userId,
          instrumentVersion,
          attemptNumber: nextNumber,
          status: "submitted",
          answersJson: answers,
          scoresJson: result.scores as Record<string, RiasecScoreRecord>,
          topCode: result.top_code,
          tieIndicatorsJson: result.tie_indicators as RiasecTieIndicators,
          submittedAt: now,
          updatedAt: now
        })
        .returning();
      if (!created) throw new Error("Failed to submit RIASEC attempt.");
      attemptId = created.id;
    }

    const [submitted] = await tx
      .select()
      .from(riasecAttempts)
      .where(eq(riasecAttempts.id, attemptId))
      .limit(1);
    if (!submitted) throw new Error("Failed to read submitted RIASEC attempt.");

    await writeAuditLog(
      {
        actorUserId: userId,
        actorRole: context.actorRole,
        action: "riasec.submitted",
        entityType: "riasec_attempt",
        entityId: submitted.id,
        metadata: {
          instrument_version: instrumentVersion,
          attempt_number: submitted.attemptNumber,
          top_code: submitted.topCode
        },
        requestId: context.requestId
      },
      tx
    );
    await recordActivity(userId, tx);

    logger.info("RIASEC attempt submitted", {
      user_id: userId,
      attempt_id: submitted.id,
      instrument_version: instrumentVersion,
      attempt_number: submitted.attemptNumber
    });

    return { attempt: submitted, instrument: instrument.instrument };
  });
}

export async function startRetake(
  userId: string,
  context: { requestId: string; actorRole: string }
) {
  return db.transaction(async (tx) => {
    const instrument = await getActiveInstrument(tx);
    const existing = await findActiveAttempt(userId, instrument.instrument.version, tx);
    if (existing) {
      return { attempt: existing, instrument: instrument.instrument, created: false };
    }
    const attempts = await tx
      .select({ attemptNumber: riasecAttempts.attemptNumber })
      .from(riasecAttempts)
      .where(
        and(
          eq(riasecAttempts.userId, userId),
          eq(riasecAttempts.instrumentVersion, instrument.instrument.version)
        )
      );
    const nextNumber = attempts.reduce((max, row) => Math.max(max, row.attemptNumber), 0) + 1;
    const now = new Date();
    const [created] = await tx
      .insert(riasecAttempts)
      .values({
        userId,
        instrumentVersion: instrument.instrument.version,
        attemptNumber: nextNumber,
        status: "in_progress",
        answersJson: {},
        updatedAt: now
      })
      .returning();
    if (!created) throw new Error("Failed to create RIASEC retake draft.");

    await writeAuditLog(
      {
        actorUserId: userId,
        actorRole: context.actorRole,
        action: "riasec.retake_started",
        entityType: "riasec_attempt",
        entityId: created.id,
        metadata: {
          instrument_version: instrument.instrument.version,
          attempt_number: created.attemptNumber
        },
        requestId: context.requestId
      },
      tx
    );

    return { attempt: created, instrument: instrument.instrument, created: true };
  });
}
