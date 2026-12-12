import {
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const aiQuotaBucketsTable = pgTable("ai_quota_buckets", {
  bucketKey: text("bucket_key").primaryKey(),
  requestCount: integer("request_count").notNull().default(0),
  tokenCount: integer("token_count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const aiActiveLeasesTable = pgTable("ai_active_leases", {
  leaseId: text("lease_id").primaryKey(),
  ipHash: text("ip_hash").notNull(),
  clientHash: text("client_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const aiUsedChallengesTable = pgTable("ai_used_challenges", {
  challengeId: text("challenge_id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
