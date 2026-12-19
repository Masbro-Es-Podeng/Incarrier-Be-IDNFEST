import "dotenv/config";
import { db, pool } from "../client.js";
import { modelManifests, rubricVersions } from "../schema/governance.js";
import { logger } from "../../observability/logger.js";

/**
 * Production-safe master governance seed.
 * Does NOT fabricate unapproved RIASEC items (OD-08), unapproved STAR descriptors (OD-09),
 * or fake official ESCO/O*NET data (OD-07).
 */
export async function seedMasterData() {
  await db
    .insert(rubricVersions)
    .values({
      version: "star-v1-id",
      name: "INKARIER STAR Baseline Rubric v1 (id-ID)",
      description:
        "Baseline PRD v3.0 STAR weights. Final scoring remains disabled until 0-4 behavioral descriptors are approved by the team (OD-09).",
      weightsJson: {
        SITUATION: 15,
        TASK: 15,
        ACTION: 25,
        RESULT: 20,
        RELEVANCE: 15,
        COMMUNICATION_CLARITY: 10
      },
      descriptorsJson: {
        status: "PENDING_TEAM_APPROVAL_OD_09",
        note: "Behavioral descriptors for levels 0-4 must be reviewed and approved before enabling production scoring."
      },
      scoringRulesJson: {
        scale_min: 0,
        scale_max: 4,
        min_transcript_words: 15,
        min_sufficient_dimensions: 3,
        required_core_dimensions: ["ACTION"],
        insufficient_returns_null_overall: true
      },
      status: "pending_approval",
      scoringEnabled: false,
      source: "INKARIER PRD v3.0",
      createdBy: "system:seed"
    })
    .onConflictDoNothing({ target: rubricVersions.version });

  await db
    .insert(modelManifests)
    .values({
      manifestVersion: "evidence-model-pending-v0",
      artifactType: "evidence_extraction",
      name: "INKARIER Evidence Extraction Service (Pending AI/ML Team Approval)",
      version: "0.0.0-pending",
      locale: "id-ID",
      license: "PENDING_AI_TEAM_VERIFICATION",
      promptVersion: "evidence-extraction-v1",
      preprocessingVersion: "transcript-clean-v1",
      approvalStatus: "pending_approval",
      metadataJson: {
        open_decision: "OD-05",
        note: "Update with actual SHA-256, artifact size, runtime, and license once AI/ML team finalizes model manifest."
      }
    })
    .onConflictDoNothing({ target: modelManifests.manifestVersion });
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("seed.ts")) {
  seedMasterData()
    .then(() => {
      logger.info("Master governance seed completed.");
    })
    .catch((error) => {
      logger.error("Master governance seed failed.", {
        error_message: error instanceof Error ? error.message : String(error)
      });
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
