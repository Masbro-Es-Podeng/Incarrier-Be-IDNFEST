import { sql } from "drizzle-orm";
import { env } from "../config/env.js";
import { db, type DbClient } from "../db/client.js";
import { userActivityDays } from "../db/schema/profile.js";

export function dateInAppTimezone(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: env.APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  return formatter.format(date);
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map((part) => Number(part));
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export async function recordActivity(
  userId: string,
  client: DbClient = db,
  count = 1
): Promise<void> {
  const today = dateInAppTimezone();
  const now = new Date();
  await client
    .insert(userActivityDays)
    .values({
      userId,
      activityDate: today,
      activityCount: count,
      firstActivityAt: now,
      lastActivityAt: now
    })
    .onConflictDoUpdate({
      target: [userActivityDays.userId, userActivityDays.activityDate],
      set: {
        activityCount: sql`${userActivityDays.activityCount} + ${count}`,
        lastActivityAt: now
      }
    });
}
