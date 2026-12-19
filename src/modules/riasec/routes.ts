import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import { riasecAttempts } from "../../db/schema/riasec.js";
import { getAuthUser, jsonData, parseJsonBody, parseUuidParam } from "../../lib/http.js";
import { AppError } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireStage } from "../../middleware/guards.js";
import type { AppEnv } from "../../types/app.js";
import {
  findActiveAttempt,
  formatAttemptFull,
  formatAttemptResult,
  formatAttemptSummary,
  getActiveInstrument,
  getLatestSubmittedAttempt,
  getOrCreateDraft,
  saveDraftAnswers,
  startRetake,
  submitAttempt
} from "./service.js";
import { EXPLORATORY_DISCLAIMER } from "./scorer.js";

const draftPutSchema = z
  .object({
    instrument_version: z.string().trim().min(1).max(120),
    answers: z.record(z.string(), z.number())
  })
  .strict();

const submitSchema = z
  .object({
    instrument_version: z.string().trim().min(1).max(120),
    answers: z.record(z.string(), z.number()).optional()
  })
  .strict();

const riasecRoutes = new Hono<AppEnv>();
riasecRoutes.use("*", requireAuth, requireStage("onboarding"));

function formatInstrumentView(instrument: Awaited<ReturnType<typeof getActiveInstrument>>["instrument"]) {
  return {
    version: instrument.version,
    title: instrument.title,
    description: instrument.description,
    status: instrument.status,
    scale: { min: instrument.scaleMin, max: instrument.scaleMax },
    expected_item_count: instrument.expectedItemCount,
    items_per_dimension: instrument.itemsPerDimension,
    source: instrument.source,
    license_note: instrument.licenseNote,
    exploratory: true,
    disclaimer: instrument.disclaimer ?? EXPLORATORY_DISCLAIMER
  };
}

riasecRoutes.get("/", async (c) => {
  const user = getAuthUser(c);
  const { instrument, items } = await getActiveInstrument();
  const [draft, latestSubmitted] = await Promise.all([
    findActiveAttempt(user.id, instrument.version),
    getLatestSubmittedAttempt(user.id)
  ]);

  return jsonData(c, {
    instrument: formatInstrumentView(instrument),
    items: items.map((item) => ({
      id: item.id,
      item_order: item.itemOrder,
      dimension: item.dimension,
      text: item.text
    })),
    draft: draft ? formatAttemptFull(draft) : null,
    latest_result:
      latestSubmitted && latestSubmitted.instrumentVersion === instrument.version
        ? formatAttemptResult(latestSubmitted, instrument.disclaimer)
        : null
  });
});

riasecRoutes.get("/draft", async (c) => {
  const user = getAuthUser(c);
  const { instrument, items } = await getActiveInstrument();
  const draft = await getOrCreateDraft(user.id, { instrument, items });
  return jsonData(c, {
    attempt: formatAttemptFull(draft),
    answers: draft.answersJson ?? {},
    answered_count: Object.keys(draft.answersJson ?? {}).length,
    total_items: items.length,
    instrument_version: instrument.version,
    scale: { min: instrument.scaleMin, max: instrument.scaleMax }
  });
});

riasecRoutes.put("/draft", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, draftPutSchema);
  const { draft, instrument } = await saveDraftAnswers(
    user.id,
    body.instrument_version,
    body.answers
  );
  const items = instrument.instrument.expectedItemCount;
  return jsonData(c, {
    attempt: formatAttemptFull(draft),
    answers: draft.answersJson ?? {},
    answered_count: Object.keys(draft.answersJson ?? {}).length,
    total_items: items,
    instrument_version: draft.instrumentVersion,
    scale: { min: instrument.instrument.scaleMin, max: instrument.instrument.scaleMax }
  });
});

riasecRoutes.post("/submit", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, submitSchema);
  const { attempt, instrument } = await submitAttempt(
    user.id,
    body.instrument_version,
    body.answers,
    { requestId: c.get("requestId"), actorRole: user.role }
  );
  return jsonData(c, formatAttemptResult(attempt, instrument.disclaimer), 201);
});

riasecRoutes.post("/retake", async (c) => {
  const user = getAuthUser(c);
  const result = await startRetake(user.id, {
    requestId: c.get("requestId"),
    actorRole: user.role
  });
  return jsonData(
    c,
    {
      attempt: formatAttemptFull(result.attempt),
      instrument_version: result.instrument.version,
      created: result.created
    },
    result.created ? 201 : 200
  );
});

riasecRoutes.get("/attempts", async (c) => {
  const user = getAuthUser(c);
  const rows = await db
    .select()
    .from(riasecAttempts)
    .where(eq(riasecAttempts.userId, user.id))
    .orderBy(desc(riasecAttempts.startedAt));
  return jsonData(c, { attempts: rows.map(formatAttemptSummary) });
});

riasecRoutes.get("/attempts/:id", async (c) => {
  const user = getAuthUser(c);
  const id = parseUuidParam(c.req.param("id"), "id");
  const [row] = await db
    .select()
    .from(riasecAttempts)
    .where(and(eq(riasecAttempts.id, id), eq(riasecAttempts.userId, user.id)))
    .limit(1);
  if (!row) {
    throw new AppError("ATTEMPT_NOT_FOUND", 404, "RIASEC attempt was not found.");
  }
  return jsonData(c, {
    attempt: formatAttemptFull(row),
    result: row.status === "submitted" ? formatAttemptResult(row) : null
  });
});

export { riasecRoutes };
export default riasecRoutes;
