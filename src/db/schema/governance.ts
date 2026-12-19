import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { contentApprovalStatusEnum, manifestTypeEnum } from "./enums.js";

export const modelManifests = pgTable(
  "model_manifests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    manifestVersion: text("manifest_version").notNull(),
    artifactType: manifestTypeEnum("artifact_type").default("evidence_extraction").notNull(),
    name: text("name").notNull(),
    version: text("version").notNull(),
    sha256: text("sha256"),
    actualSizeBytes: bigint("actual_size_bytes", { mode: "number" }),
    runtime: text("runtime"),
    quantization: text("quantization"),
    locale: text("locale"),
    license: text("license").notNull(),
    sourceUrl: text("source_url"),
    promptVersion: text("prompt_version"),
    preprocessingVersion: text("preprocessing_version"),
    approvalStatus: contentApprovalStatusEnum("approval_status")
      .default("pending_approval")
      .notNull(),
    metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>().default({}).notNull(),
    approvedBy: text("approved_by"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("model_manifests_version_uq").on(table.manifestVersion),
    index("model_manifests_type_status_idx").on(table.artifactType, table.approvalStatus)
  ]
);

export const rubricVersions = pgTable("rubric_versions", {
  version: text("version").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  weightsJson: jsonb("weights_json").$type<Record<string, number>>().notNull(),
  descriptorsJson: jsonb("descriptors_json").$type<Record<string, unknown>>().default({}).notNull(),
  scoringRulesJson: jsonb("scoring_rules_json")
    .$type<Record<string, unknown>>()
    .default({})
    .notNull(),
  status: contentApprovalStatusEnum("status").default("pending_approval").notNull(),
  scoringEnabled: boolean("scoring_enabled").default(false).notNull(),
  source: text("source"),
  createdBy: text("created_by"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

export const contentRevisions = pgTable(
  "content_revisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    version: text("version"),
    action: text("action").notNull(),
    statusFrom: text("status_from"),
    statusTo: text("status_to"),
    editorUserId: text("editor_user_id").references(() => user.id, { onDelete: "set null" }),
    reviewerUserId: text("reviewer_user_id").references(() => user.id, { onDelete: "set null" }),
    source: text("source"),
    reason: text("reason"),
    changedFieldsJson: jsonb("changed_fields_json")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("content_revisions_entity_idx").on(table.entityType, table.entityId),
    index("content_revisions_created_idx").on(table.createdAt)
  ]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorUserId: text("actor_user_id").references(() => user.id, { onDelete: "set null" }),
    actorRole: text("actor_role"),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>().default({}).notNull(),
    requestId: text("request_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorUserId),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_idx").on(table.createdAt)
  ]
);

export const idempotencyRecords = pgTable(
  "idempotency_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scope: text("scope").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    requestHash: text("request_hash").notNull(),
    resourceType: text("resource_type"),
    resourceId: text("resource_id"),
    responseStatus: integer("response_status"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("idempotency_records_user_scope_key_uq").on(
      table.userId,
      table.scope,
      table.idempotencyKey
    )
  ]
);
