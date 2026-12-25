import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import { userSettings } from "../../db/schema/profile.js";
import { getAuthUser, jsonData, parseJsonBody } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { writeAuditLog } from "../../services/audit.js";
import { supportedLocaleSchema } from "../identity/schemas.js";
import type { AppEnv } from "../../types/app.js";

const settingsPatchSchema = z
  .object({
    locale: supportedLocaleSchema.optional(),
    subtitle_enabled: z.boolean().optional(),
    voice_rate: z.number().int().min(50).max(200).optional(),
    voice_volume: z.number().int().min(0).max(100).optional(),
    input_method: z.enum(["voice", "text"]).optional(),
    font_size: z.enum(["small", "medium", "large", "xlarge"]).optional(),
    contrast_mode: z.enum(["normal", "high"]).optional(),
    reduced_motion: z.boolean().optional()
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one setting field must be provided."
  });

function formatSettings(row: typeof userSettings.$inferSelect | undefined) {
  return {
    locale: row?.locale ?? "id-ID",
    subtitle_enabled: row?.subtitleEnabled ?? true,
    voice_rate: row?.voiceRate ?? 100,
    voice_volume: row?.voiceVolume ?? 100,
    input_method: row?.inputMethod ?? "text",
    font_size: row?.fontSize ?? "medium",
    contrast_mode: row?.contrastMode ?? "normal",
    reduced_motion: row?.reducedMotion ?? false,
    updated_at: row?.updatedAt?.toISOString() ?? null
  };
}

export const settingsRoutes = new Hono<AppEnv>();
settingsRoutes.use("/settings", requireAuth);

settingsRoutes.get("/settings", async (c) => {
  const user = getAuthUser(c);
  const [row] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, user.id))
    .limit(1);
  return jsonData(c, formatSettings(row));
});

settingsRoutes.patch("/settings", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, settingsPatchSchema);
  const now = new Date();

  const [existing] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, user.id))
    .limit(1);

  const nextValues = {
    locale: body.locale ?? existing?.locale ?? "id-ID",
    subtitleEnabled: body.subtitle_enabled ?? existing?.subtitleEnabled ?? true,
    voiceRate: body.voice_rate ?? existing?.voiceRate ?? 100,
    voiceVolume: body.voice_volume ?? existing?.voiceVolume ?? 100,
    inputMethod: body.input_method ?? existing?.inputMethod ?? "text",
    fontSize: body.font_size ?? existing?.fontSize ?? "medium",
    contrastMode: body.contrast_mode ?? existing?.contrastMode ?? "normal",
    reducedMotion: body.reduced_motion ?? existing?.reducedMotion ?? false,
    updatedAt: now
  };

  const [saved] = existing
    ? await db
        .update(userSettings)
        .set(nextValues)
        .where(eq(userSettings.userId, user.id))
        .returning()
    : await db
        .insert(userSettings)
        .values({ userId: user.id, ...nextValues })
        .returning();

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "settings.updated",
    entityType: "user_settings",
    entityId: saved?.id ?? user.id,
    metadata: { fields: Object.keys(body) },
    requestId: c.get("requestId")
  });

  return jsonData(c, formatSettings(saved));
});

export default settingsRoutes;
