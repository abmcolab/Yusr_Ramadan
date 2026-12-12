import assert from "node:assert/strict";
import crypto from "node:crypto";
import { once } from "node:events";
import { mock, test } from "node:test";
import { pool } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import app from "../src/app";
import {
  AI_LIMITS,
  acquireAiConcurrencyLease,
  releaseAiConcurrencyLease,
  reserveAiQuota,
  countLeadingZeroBits,
} from "../src/lib/aiGuard";

test("shared AI protection (isolated PostgreSQL schema; no provider calls)", async (t) => {
  const schema = `ai_guard_test_${crypto.randomBytes(8).toString("hex")}`;
  // Every pooled connection uses a disposable namespace, never application data.
  pool.options.options = `-c search_path=${schema}`;
  await pool.query(`CREATE SCHEMA "${schema}"`);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api`;
  let calls = 0;
  let hold: Promise<void> | undefined;
  let providerOptions: unknown;
  const stub = mock.method(openai.chat.completions, "create", async (_body, options) => {
    calls++;
    providerOptions = options;
    await hold;
    return {
      choices: [{ message: { content: JSON.stringify({
        days: [{ day: "Day 1", suhur: "Oats", iftar: "Rice" }],
        groceries: [],
        typicalIngredients: ["rice"],
        flags: [],
      }) } }],
    };
  });
  const originalLimits = { ...AI_LIMITS };
  const clear = async () => {
    Object.assign(AI_LIMITS, originalLimits);
    await pool.query("TRUNCATE ai_quota_buckets, ai_active_leases, ai_used_challenges");
  };
  const proof = async (clientToken?: string) => {
    const response = await fetch(`${base}/ai/challenge`, {
      headers: clientToken ? { "x-ai-client-token": clientToken } : {},
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const challenge = await response.json();
    for (let nonce = 0; ; nonce++) {
      const digest = crypto.createHash("sha256").update(`${challenge.challengeId}:${nonce}`).digest();
      if (countLeadingZeroBits(digest) >= challenge.difficulty) {
        return {
          challenge,
          headers: { "x-ai-challenge": challenge.challengeToken, "x-ai-nonce": String(nonce) },
        };
      }
    }
  };
  const post = (path: string, headers = {}, body = { dish: "rice" }) =>
    fetch(`${base}/ai/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  const assertLeasesReleased = async () => {
    // HTTP output may reach the caller before the handler's async finally ends.
    for (let i = 0; i < 100; i++) {
      if ((await pool.query("SELECT * FROM ai_active_leases")).rowCount === 0) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.fail("Concurrency lease was not released");
  };
  try {
    await t.test("both paid routes reject missing verification without provider spend", async () => {
      const before = calls;
      assert.equal((await post("meal-plan")).status, 403);
      assert.equal((await post("halal-check")).status, 403);
      assert.equal(calls, before);
    });

    await t.test("accepts a valid proof once; denies replays, tampering, and forged proxy IPs", async () => {
      await clear();
      const p = await proof();
      assert.equal((await post("halal-check", p.headers)).status, 200);
      const before = calls;
      assert.equal((await post("meal-plan", p.headers)).status, 403);
      assert.equal((await post("halal-check", {
        ...p.headers, "x-ai-challenge": `${p.headers["x-ai-challenge"]}bad`,
      })).status, 403);
      assert.equal(calls, before);
      assert.deepEqual(providerOptions, { timeout: 30_000, maxRetries: 0 });
      const fresh = await proof(p.challenge.clientToken);
      assert.equal(fresh.challenge.clientToken, p.challenge.clientToken);
      // Default trust proxy is false: an arbitrary header cannot change quota identity.
      AI_LIMITS.ip10mRequests = 1;
      const blocked = await post("halal-check", { ...fresh.headers, "x-forwarded-for": "192.0.2.77" });
      assert.equal(blocked.status, 429);
      assert.ok(blocked.headers.get("retry-after"));
      assert.equal(calls, before);
    });

    await t.test("expired, wrong-IP, and invalid-work challenges fail before billing", async () => {
      await clear();
      const { challenge } = await proof();
      const [payload] = challenge.challengeToken.split(".");
      const original = JSON.parse(Buffer.from(payload, "base64url").toString());
      const sign = (changes: object) => {
        const encoded = Buffer.from(JSON.stringify({ ...original, ...changes })).toString("base64url");
        const sig = crypto.createHmac("sha256", process.env.SESSION_SECRET!.trim())
          .update(`challenge:${encoded}`).digest("hex");
        return `${encoded}.${sig}`;
      };
      const before = calls;
      for (const changes of [{ exp: Date.now() - 1 }, { iph: "wrong-ip" }]) {
        assert.equal((await post("halal-check", {
          "x-ai-challenge": sign(changes), "x-ai-nonce": "0",
        })).status, 403);
      }
      let badNonce = 0;
      while (countLeadingZeroBits(crypto.createHash("sha256")
        .update(`${challenge.challengeId}:${badNonce}`).digest()) >= challenge.difficulty) badNonce++;
      assert.equal((await post("halal-check", {
        "x-ai-challenge": challenge.challengeToken, "x-ai-nonce": String(badNonce),
      })).status, 403);
      assert.equal(calls, before);
    });

    await t.test("challenge issuance has a persistent IP throttle", async () => {
      await clear();
      AI_LIMITS.challengeIp10mRequests = 1;
      await proof();
      const blocked = await fetch(`${base}/ai/challenge`, { headers: { "x-forwarded-for": "192.0.2.78" } });
      assert.equal(blocked.status, 429);
      assert.ok(blocked.headers.get("retry-after"));
    });

    await t.test("global hourly requests aggregate identities and roll back rejected reservations", async () => {
      await clear();
      AI_LIMITS.globalHourlyRequests = 3;
      const results = await Promise.all(Array.from({ length: 12 }, (_, i) =>
        reserveAiQuota({ ipHash: `ip${i}`, clientHash: `client${i}`, reservedTokens: 100 })));
      assert.equal(results.filter((r) => r.ok).length, 3);
      const rows = await pool.query("SELECT request_count, token_count FROM ai_quota_buckets WHERE bucket_key LIKE 'global:%'");
      assert.equal(rows.rows.length, 2);
      assert.ok(rows.rows.every((row) => row.request_count === 3 && row.token_count === 300));
    });

    await t.test("rejects a first reservation larger than the token ceiling", async () => {
      await clear();
      AI_LIMITS.globalHourlyTokens = 99;
      const result = await reserveAiQuota({ ipHash: "ip", clientHash: "client", reservedTokens: 100 });
      assert.equal(result.ok, false);
      assert.equal((await pool.query("SELECT * FROM ai_quota_buckets")).rowCount, 0);
    });

    await t.test("daily quota, token quota, IP quota, and client quota enforce independent limits", async () => {
      for (const limit of [
        "globalDailyRequests", "globalHourlyTokens", "globalDailyTokens",
        "ip10mRequests", "ipDailyRequests", "clientDailyRequests",
      ] as const) {
        await clear();
        AI_LIMITS[limit] = limit.endsWith("Tokens") ? 100 : 1;
        assert.equal((await reserveAiQuota({ ipHash: "ip", clientHash: "client", reservedTokens: 100 })).ok, true);
        assert.equal((await reserveAiQuota({ ipHash: "ip", clientHash: "client", reservedTokens: 100 })).ok, false);
      }
    });

    await t.test("concurrency leases serialize competing admissions and release capacity", async () => {
      await clear();
      AI_LIMITS.maxGlobalConcurrency = 2;
      const results = await Promise.all(Array.from({ length: 10 }, (_, i) =>
        acquireAiConcurrencyLease({ ipHash: `ip${i}`, clientHash: `client${i}` })));
      const accepted = results.filter((r) => r.ok);
      assert.equal(accepted.length, 2);
      await releaseAiConcurrencyLease(accepted[0].leaseId);
      assert.equal((await acquireAiConcurrencyLease({ ipHash: "new", clientHash: "new" })).ok, true);
      await pool.query("UPDATE ai_active_leases SET expires_at = NOW() - interval '1 second'");
      assert.equal((await acquireAiConcurrencyLease({ ipHash: "new", clientHash: "new" })).ok, true);
    });

    await t.test("IP and client concurrency are enforced independently", async () => {
      for (const field of ["ipHash", "clientHash"] as const) {
        await clear();
        AI_LIMITS.maxPerIpConcurrency = 1;
        AI_LIMITS.maxPerClientConcurrency = 1;
        assert.equal((await acquireAiConcurrencyLease({ ipHash: "ip", clientHash: "client" })).ok, true);
        const result = await acquireAiConcurrencyLease({
          ipHash: "other", clientHash: "other", [field]: field === "ipHash" ? "ip" : "client",
        });
        assert.equal(result.ok, false);
        if (!result.ok) assert.equal(result.status, 429);
      }
    });

    await t.test("HTTP concurrency and quota checks stop provider calls", async () => {
      await clear();
      const first = await proof();
      const second = await proof();
      let release!: () => void;
      hold = new Promise<void>((resolve) => { release = resolve; });
      AI_LIMITS.maxGlobalConcurrency = 1;
      const before = calls;
      const pending = post("halal-check", first.headers);
      try {
        for (let i = 0; i < 100 && calls === before; i++) {
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        assert.equal(calls, before + 1);
        assert.equal((await post("meal-plan", second.headers)).status, 503);
        assert.equal(calls, before + 1);
      } finally { release(); hold = undefined; await pending; }
      AI_LIMITS.globalHourlyRequests = 1;
      assert.equal((await post("meal-plan", (await proof()).headers)).status, 503);
      assert.equal(calls, before + 1);
      await assertLeasesReleased();
    });

    await t.test("provider errors retain quota charges and release concurrency", async () => {
      await clear();
      stub.mock.mockImplementationOnce(async () => { calls++; throw new Error("provider failure"); });
      const p = await proof();
      assert.equal((await post("meal-plan", p.headers)).status, 502);
      const rows = await pool.query("SELECT request_count, token_count FROM ai_quota_buckets WHERE bucket_key LIKE 'global:%'");
      assert.ok(rows.rows.every((r) => r.request_count === 1 && r.token_count === 8000));
      await assertLeasesReleased();
    });

    await t.test("storage failures fail closed before provider access", async () => {
      await clear();
      const p = await proof();
      const before = calls;
      await pool.query("ALTER TABLE ai_used_challenges RENAME TO temporarily_unavailable");
      assert.equal((await post("halal-check", p.headers)).status, 503);
      assert.equal(calls, before);
    });
  } finally {
    stub.mock.restore();
    Object.assign(AI_LIMITS, originalLimits);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await pool.query(`DROP SCHEMA "${schema}" CASCADE`);
    await pool.end();
  }
});
