import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, pool } from "../client.js";
import { user } from "../schema/auth.js";
import { logger } from "../../observability/logger.js";

async function run() {
  const email = process.argv[2]?.trim().toLowerCase();
  const role = (process.argv[3]?.trim().toLowerCase() ?? "admin") as "admin" | "editor" | "user";

  if (!email) {
    console.error("Usage: npm run admin:promote -- <email> [admin|editor|user]");
    process.exitCode = 1;
    return;
  }
  if (!["admin", "editor", "user"].includes(role)) {
    console.error("Role must be one of: admin, editor, user");
    process.exitCode = 1;
    return;
  }

  const [updated] = await db
    .update(user)
    .set({ role, updatedAt: new Date() })
    .where(eq(user.email, email))
    .returning({ id: user.id, email: user.email, role: user.role });

  if (!updated) {
    console.error(`User with email '${email}' was not found.`);
    process.exitCode = 1;
    return;
  }

  logger.info("User role updated.", { user_id: updated.id, role: updated.role });
}

run()
  .catch((error) => {
    logger.error("Failed to update user role.", {
      error_message: error instanceof Error ? error.message : String(error)
    });
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
