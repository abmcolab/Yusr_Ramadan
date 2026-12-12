import crypto from "node:crypto";
import type { Request } from "express";
import { pool } from "@workspace/db";
import { logger } from "./logger";

const CONCURRENCY_LOCK_ID = 73918241;
const LEASE_TTL_SECONDS = 60;
const CHALLENGE_TTL_MS = 2 * 60 * 1000;
const TEN_MINUTES_MS = 10 * 60 * 1000;

function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 2_000_000_000) {
    throw new Error(`Invalid positive integer configuration: ${name}`);
  }
  return parsed;
}

export const AI_LIMITS = {
  powDifficulty: 15,
  challengeIp10mRequests: readPositiveIntEnv("AI_CHALLENGE_IP_10M_REQUESTS", 20),

  globalHourlyRequests: readPositiveIntEnv("AI_GLOBAL_HOURLY_REQUESTS", 60),
  globalHourlyTokens: readPositiveIntEnv("AI_GLOBAL_HOURLY_TOKENS", 120_000),

  globalDailyRequests: readPositiveIntEnv("AI_GLOBAL_DAILY_REQUESTS", 300),
  globalDailyTokens: readPositiveIntEnv("AI_GLOBAL_DAILY_TOKENS", 500_000),

  ip10mRequests: readPositiveIntEnv("AI_IP_10M_REQUESTS", 8),
  ip10mTokens: readPositiveIntEnv("AI_IP_10M_TOKENS", 20_000),

  ipDailyRequests: readPositiveIntEnv("AI_IP_DAILY_REQUESTS", 30),
  ipDailyTokens: readPositiveIntEnv("AI_IP_DAILY_TOKENS", 60_000),

  clientDailyRequests: readPositiveIntEnv("AI_CLIENT_DAILY_REQUESTS", 25),
  clientDailyTokens: readPositiveIntEnv("AI_CLIENT_DAILY_TOKENS", 50_000),

  maxGlobalConcurrency: readPositiveIntEnv("AI_MAX_GLOBAL_CONCURRENCY", 5),
  maxPerIpConcurrency: readPositiveIntEnv("AI_MAX_PER_IP_CONCURRENCY", 2),
  maxPerClientConcurrency: readPositiveIntEnv("AI_MAX_PER_CLIENT_CONCURRENCY", 2),
};

function getSigningSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  throw new Error("SESSION_SECRET is required for AI challenge signing.");
}

function hmacHex(purpose: string, value: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${purpose}:${value}`)
    .digest("hex");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  } catch {
    return false;
  }
}

export function getClientIpHash(req: Request): string {
  const rawIp = req.ip || req.socket.remoteAddress || "unknown";
  return hmacHex("ip", rawIp).slice(0, 32);
}

function hashClientId(clientId: string): string {
  return hmacHex("client", clientId).slice(0, 32);
}

function signClientId(clientId: string): string {
  const sig = hmacHex("client-token", clientId).slice(0, 32);
  return `${clientId}.${sig}`;
}

function verifyClientToken(token: unknown): string | null {
  if (typeof token !== "string") return null;
  const trimmed = token.trim();
  const dotIdx = trimmed.indexOf(".");
  if (dotIdx <= 0 || dotIdx === trimmed.length - 1) return null;
  const clientId = trimmed.slice(0, dotIdx);
  const sig = trimmed.slice(dotIdx + 1);
  if (!/^[a-f0-9]{32}$/.test(clientId) || !/^[a-f0-9]{32}$/.test(sig)) {
    return null;
  }
  const expected = hmacHex("client-token", clientId).slice(0, 32);
  return timingSafeHexEqual(sig, expected) ? clientId : null;
}

let tablesReadyPromise: Promise<void> | null = null;

async function ensureAiTables(): Promise<void> {
  if (!tablesReadyPromise) {
    tablesReadyPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS ai_quota_buckets (
          bucket_key TEXT PRIMARY KEY,
          request_count INTEGER NOT NULL DEFAULT 0,
          token_count INTEGER NOT NULL DEFAULT 0,
          expires_at TIMESTAMPTZ NOT NULL
        );
        CREATE TABLE IF NOT EXISTS ai_active_leases (
          lease_id TEXT PRIMARY KEY,
          ip_hash TEXT NOT NULL,
          client_hash TEXT NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL
        );
        CREATE TABLE IF NOT EXISTS ai_used_challenges (
          challenge_id TEXT PRIMARY KEY,
          expires_at TIMESTAMPTZ NOT NULL
        );
      `);
    })().catch((err) => {
      tablesReadyPromise = null;
      throw err;
    });
  }
  await tablesReadyPromise;
}

function maybePruneExpiredRows(): void {
  if (Math.random() > 0.02) return;
  void pool
    .query(`
      DELETE FROM ai_quota_buckets WHERE expires_at < NOW();
      DELETE FROM ai_used_challenges WHERE expires_at < NOW();
      DELETE FROM ai_active_leases WHERE expires_at < NOW();
    `)
    .catch((err) => {
      logger.warn({ err }, "Failed to prune expired AI guard rows");
    });
}

function getWindowKeys(nowMs: number) {
  const d = new Date(nowMs);
  const iso = d.toISOString();
  const dayKey = iso.slice(0, 10); // YYYY-MM-DD
  const hourKey = iso.slice(0, 13); // YYYY-MM-DDTHH
  const tenMinWindow = Math.floor(nowMs / TEN_MINUTES_MS);

  const nextTenMinMs = (tenMinWindow + 1) * TEN_MINUTES_MS;
  const nextHourMs = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    d.getUTCHours() + 1,
    0,
    0,
    0,
  );
  const nextDayMs = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );

  return {
    dayKey,
    hourKey,
    tenMinWindow,
    tenMinExpiresAt: new Date(nextTenMinMs + 60_000),
    hourExpiresAt: new Date(nextHourMs + 60_000),
    dayExpiresAt: new Date(nextDayMs + 60_000),
    tenMinRetryAfterSec: Math.max(1, Math.ceil((nextTenMinMs - nowMs) / 1000)),
    hourRetryAfterSec: Math.max(1, Math.ceil((nextHourMs - nowMs) / 1000)),
    dayRetryAfterSec: Math.max(1, Math.ceil((nextDayMs - nowMs) / 1000)),
  };
}

interface BucketSpec {
  key: string;
  maxRequests: number;
  maxTokens: number;
  expiresAt: Date;
  retryAfterSec: number;
  status: 429 | 503;
  error: string;
}

const ATOMIC_BUCKET_SQL = `
  INSERT INTO ai_quota_buckets (bucket_key, request_count, token_count, expires_at)
  SELECT $1::text, 1, $2::integer, $3::timestamptz
  WHERE 1 <= $4::integer AND $2::integer <= $5::integer
  ON CONFLICT (bucket_key) DO UPDATE SET
    request_count = CASE
      WHEN ai_quota_buckets.expires_at < NOW() THEN 1
      ELSE ai_quota_buckets.request_count + 1
    END,
    token_count = CASE
      WHEN ai_quota_buckets.expires_at < NOW() THEN EXCLUDED.token_count
      ELSE ai_quota_buckets.token_count + EXCLUDED.token_count
    END,
    expires_at = CASE
      WHEN ai_quota_buckets.expires_at < NOW() THEN EXCLUDED.expires_at
      ELSE ai_quota_buckets.expires_at
    END
  WHERE
    (ai_quota_buckets.expires_at < NOW() AND 1 <= $4 AND EXCLUDED.token_count <= $5)
    OR
    (ai_quota_buckets.expires_at >= NOW() AND ai_quota_buckets.request_count + 1 <= $4 AND ai_quota_buckets.token_count + EXCLUDED.token_count <= $5)
  RETURNING bucket_key
`;

export interface IssuedChallenge {
  challengeToken: string;
  challengeId: string;
  difficulty: number;
  expiresAt: number;
  clientToken: string;
}

export async function issueAiChallenge(
  req: Request,
): Promise<
  | { ok: true; challenge: IssuedChallenge }
  | { ok: false; status: 429 | 503; retryAfterSec?: number; error: string }
> {
  try {
    await ensureAiTables();
    maybePruneExpiredRows();

    const ipHash = getClientIpHash(req);
    const nowMs = Date.now();
    const windows = getWindowKeys(nowMs);
    const challengeBucketKey = `challenge:ip:10m:${ipHash}:${windows.tenMinWindow}`;

    const result = await pool.query(ATOMIC_BUCKET_SQL, [
      challengeBucketKey,
      0,
      windows.tenMinExpiresAt,
      AI_LIMITS.challengeIp10mRequests,
      1,
    ]);

    if (result.rowCount === 0) {
      return {
        ok: false,
        status: 429,
        retryAfterSec: windows.tenMinRetryAfterSec,
        error: "Too many challenge requests. Please wait a few minutes and try again.",
      };
    }

    const existingCid = verifyClientToken(req.header("x-ai-client-token"));
    const clientId = existingCid ?? crypto.randomBytes(16).toString("hex");
    const clientToken = signClientId(clientId);

    const challengeId = crypto.randomBytes(16).toString("hex");
    const difficulty = AI_LIMITS.powDifficulty;
    const expiresAt = nowMs + CHALLENGE_TTL_MS;

    const payloadJson = JSON.stringify({
      id: challengeId,
      cid: clientId,
      d: difficulty,
      exp: expiresAt,
      iph: ipHash,
    });
    const encodedPayload = Buffer.from(payloadJson, "utf8").toString("base64url");
    const sig = hmacHex("challenge", encodedPayload);
    const challengeToken = `${encodedPayload}.${sig}`;

    return {
      ok: true,
      challenge: {
        challengeToken,
        challengeId,
        difficulty,
        expiresAt,
        clientToken,
      },
    };
  } catch (err) {
    logger.error({ err }, "Failed to issue AI challenge");
    return {
      ok: false,
      status: 503,
      error: "AI service protection is temporarily unavailable. Please try again shortly.",
    };
  }
}

export function countLeadingZeroBits(buf: Buffer): number {
  let count = 0;
  for (const byte of buf) {
    if (byte === 0) {
      count += 8;
    } else {
      count += Math.clz32(byte) - 24;
      break;
    }
  }
  return count;
}

interface ChallengePayload {
  id: string;
  cid: string;
  d: number;
  exp: number;
  iph: string;
}

export async function verifyAndConsumeAiChallenge(
  req: Request,
): Promise<
  | { ok: true; ipHash: string; clientHash: string }
  | { ok: false; status: 403 | 503; error: string }
> {
  try {
    await ensureAiTables();

    const token = req.header("x-ai-challenge")?.trim();
    const nonce = req.header("x-ai-nonce")?.trim();

    if (!token || token.length > 1024 || !nonce || !/^[0-9]{1,16}$/.test(nonce)) {
      return {
        ok: false,
        status: 403,
        error: "Valid AI verification challenge is required.",
      };
    }

    const dotIdx = token.indexOf(".");
    if (dotIdx <= 0 || dotIdx === token.length - 1) {
      return {
        ok: false,
        status: 403,
        error: "Invalid AI verification challenge.",
      };
    }

    const encodedPayload = token.slice(0, dotIdx);
    const sig = token.slice(dotIdx + 1);
    const expectedSig = hmacHex("challenge", encodedPayload);
    if (!timingSafeHexEqual(sig, expectedSig)) {
      return {
        ok: false,
        status: 403,
        error: "Invalid AI verification challenge signature.",
      };
    }

    let payload: ChallengePayload;
    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, "base64url").toString("utf8"),
      ) as ChallengePayload;
    } catch {
      return {
        ok: false,
        status: 403,
        error: "Malformed AI verification challenge.",
      };
    }

    if (
      typeof payload.id !== "string" ||
      !/^[a-f0-9]{32}$/.test(payload.id) ||
      typeof payload.cid !== "string" ||
      !/^[a-f0-9]{32}$/.test(payload.cid) ||
      typeof payload.d !== "number" ||
      payload.d !== AI_LIMITS.powDifficulty ||
      typeof payload.exp !== "number" ||
      typeof payload.iph !== "string"
    ) {
      return {
        ok: false,
        status: 403,
        error: "Invalid AI verification challenge payload.",
      };
    }

    if (!Number.isSafeInteger(payload.exp) || Date.now() >= payload.exp) {
      return {
        ok: false,
        status: 403,
        error: "AI verification challenge has expired. Please try again.",
      };
    }

    const ipHash = getClientIpHash(req);
    if (!timingSafeHexEqual(payload.iph, ipHash)) {
      return {
        ok: false,
        status: 403,
        error: "AI verification challenge does not match caller.",
      };
    }

    const digest = crypto
      .createHash("sha256")
      .update(`${payload.id}:${nonce}`)
      .digest();

    if (countLeadingZeroBits(digest) < payload.d) {
      return {
        ok: false,
        status: 403,
        error: "Invalid AI verification proof.",
      };
    }

    const consumeRes = await pool.query(
      `INSERT INTO ai_used_challenges (challenge_id, expires_at)
       VALUES ($1, $2)
       ON CONFLICT (challenge_id) DO NOTHING
       RETURNING challenge_id`,
      [payload.id, new Date(payload.exp + 60_000)],
    );

    if (consumeRes.rowCount === 0) {
      return {
        ok: false,
        status: 403,
        error: "AI verification challenge has already been used.",
      };
    }

    return {
      ok: true,
      ipHash,
      clientHash: hashClientId(payload.cid),
    };
  } catch (err) {
    logger.error({ err }, "Failed to verify AI challenge");
    return {
      ok: false,
      status: 503,
      error: "AI service protection is temporarily unavailable. Please try again shortly.",
    };
  }
}

export interface QuotaReservation {
  bucketKeys: string[];
  reservedTokens: number;
}

export async function reserveAiQuota(params: {
  ipHash: string;
  clientHash: string;
  reservedTokens: number;
}): Promise<
  | { ok: true; reservation: QuotaReservation }
  | { ok: false; status: 429 | 503; retryAfterSec?: number; error: string }
> {
  const nowMs = Date.now();
  const windows = getWindowKeys(nowMs);

  const buckets: BucketSpec[] = [
    {
      key: `global:hour:${windows.hourKey}`,
      maxRequests: AI_LIMITS.globalHourlyRequests,
      maxTokens: AI_LIMITS.globalHourlyTokens,
      expiresAt: windows.hourExpiresAt,
      retryAfterSec: windows.hourRetryAfterSec,
      status: 503,
      error: "AI service has reached its hourly capacity limit. Please try again later.",
    },
    {
      key: `global:day:${windows.dayKey}`,
      maxRequests: AI_LIMITS.globalDailyRequests,
      maxTokens: AI_LIMITS.globalDailyTokens,
      expiresAt: windows.dayExpiresAt,
      retryAfterSec: windows.dayRetryAfterSec,
      status: 503,
      error: "AI service has reached its daily capacity limit. Please try again tomorrow.",
    },
    {
      key: `ip:10m:${params.ipHash}:${windows.tenMinWindow}`,
      maxRequests: AI_LIMITS.ip10mRequests,
      maxTokens: AI_LIMITS.ip10mTokens,
      expiresAt: windows.tenMinExpiresAt,
      retryAfterSec: windows.tenMinRetryAfterSec,
      status: 429,
      error: "Too many requests. Please wait a few minutes and try again.",
    },
    {
      key: `ip:day:${params.ipHash}:${windows.dayKey}`,
      maxRequests: AI_LIMITS.ipDailyRequests,
      maxTokens: AI_LIMITS.ipDailyTokens,
      expiresAt: windows.dayExpiresAt,
      retryAfterSec: windows.dayRetryAfterSec,
      status: 429,
      error: "Daily request limit reached for your connection. Please try again tomorrow.",
    },
    {
      key: `client:day:${params.clientHash}:${windows.dayKey}`,
      maxRequests: AI_LIMITS.clientDailyRequests,
      maxTokens: AI_LIMITS.clientDailyTokens,
      expiresAt: windows.dayExpiresAt,
      retryAfterSec: windows.dayRetryAfterSec,
      status: 429,
      error: "Daily AI usage limit reached. Please try again tomorrow.",
    },
  ];

  let client;
  try {
    await ensureAiTables();
    client = await pool.connect();
    await client.query("BEGIN");

    for (const bucket of buckets) {
      const res = await client.query(ATOMIC_BUCKET_SQL, [
        bucket.key,
        params.reservedTokens,
        bucket.expiresAt,
        bucket.maxRequests,
        bucket.maxTokens,
      ]);
      if (res.rowCount === 0) {
        await client.query("ROLLBACK");
        return {
          ok: false,
          status: bucket.status,
          retryAfterSec: bucket.retryAfterSec,
          error: bucket.error,
        };
      }
    }

    await client.query("COMMIT");
    return {
      ok: true,
      reservation: {
        bucketKeys: buckets.map((b) => b.key),
        reservedTokens: params.reservedTokens,
      },
    };
  } catch (err) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // ignore rollback error
      }
    }
    logger.error({ err }, "Failed to reserve AI quota");
    return {
      ok: false,
      status: 503,
      error: "AI quota service is temporarily unavailable. Please try again shortly.",
    };
  } finally {
    client?.release();
  }
}

export async function acquireAiConcurrencyLease(params: {
  ipHash: string;
  clientHash: string;
}): Promise<
  | { ok: true; leaseId: string }
  | { ok: false; status: 429 | 503; retryAfterSec: number; error: string }
> {
  let client;
  try {
    await ensureAiTables();
    client = await pool.connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [CONCURRENCY_LOCK_ID]);

    await client.query("DELETE FROM ai_active_leases WHERE expires_at < NOW()");

    const countRes = await client.query<{
      global_count: string;
      ip_count: string;
      client_count: string;
    }>(
      `SELECT
         COUNT(*)::text AS global_count,
         COUNT(*) FILTER (WHERE ip_hash = $1)::text AS ip_count,
         COUNT(*) FILTER (WHERE client_hash = $2)::text AS client_count
       FROM ai_active_leases
       WHERE expires_at >= NOW()`,
      [params.ipHash, params.clientHash],
    );

    const row = countRes.rows[0];
    const globalCount = Number.parseInt(row?.global_count ?? "0", 10);
    const ipCount = Number.parseInt(row?.ip_count ?? "0", 10);
    const clientCount = Number.parseInt(row?.client_count ?? "0", 10);

    if (globalCount >= AI_LIMITS.maxGlobalConcurrency) {
      await client.query("ROLLBACK");
      return {
        ok: false,
        status: 503,
        retryAfterSec: 5,
        error: "AI service is busy right now. Please try again in a few seconds.",
      };
    }

    if (
      ipCount >= AI_LIMITS.maxPerIpConcurrency ||
      clientCount >= AI_LIMITS.maxPerClientConcurrency
    ) {
      await client.query("ROLLBACK");
      return {
        ok: false,
        status: 429,
        retryAfterSec: 5,
        error: "Too many concurrent AI requests. Please wait for your current request to finish.",
      };
    }

    const leaseId = crypto.randomBytes(16).toString("hex");
    await client.query(
      `INSERT INTO ai_active_leases (lease_id, ip_hash, client_hash, expires_at)
       VALUES ($1, $2, $3, NOW() + ($4 || ' seconds')::interval)`,
      [leaseId, params.ipHash, params.clientHash, String(LEASE_TTL_SECONDS)],
    );

    await client.query("COMMIT");
    return { ok: true, leaseId };
  } catch (err) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // ignore rollback error
      }
    }
    logger.error({ err }, "Failed to acquire AI concurrency lease");
    return {
      ok: false,
      status: 503,
      retryAfterSec: 5,
      error: "AI service is temporarily unavailable. Please try again shortly.",
    };
  } finally {
    client?.release();
  }
}

export async function releaseAiConcurrencyLease(leaseId: string): Promise<void> {
  try {
    await pool.query("DELETE FROM ai_active_leases WHERE lease_id = $1", [leaseId]);
  } catch (err) {
    logger.warn({ err, leaseId }, "Failed to release AI concurrency lease");
  }
}

