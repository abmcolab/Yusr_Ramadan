# AI resource limits

Both billable AI routes require a fresh proof-of-work challenge. The mobile API
client obtains and solves it automatically; no account or login flow was added.
Existing clients must update with the server: requests without proof receive
403, and no provider request runs.

## Enforcement

- `GET /api/ai/challenge` issues a signed two-minute, IP-bound challenge.
  SHA-256 of `challengeId:nonce` must have at least 15 leading zero bits.
  The decimal nonce and signed token go in `x-ai-nonce` and `x-ai-challenge`.
- Challenge IDs are consumed once in PostgreSQL, including across replicas.
  Replays, modified signatures, expired challenges, and incorrect work fail closed.
- `x-ai-client-token` lets a client retain a server-issued pseudonymous quota
  identity when obtaining another challenge. It is not an authenticated account
  or proof of premium entitlement. Proof-of-work raises automated request cost;
  shared global quotas remain the authoritative provider-usage boundary even
  when attackers rotate IPs and client tokens.
- PostgreSQL atomically reserves request counts and conservative total-token
  allowances before any provider request: 8,000 for meal planning and 3,500 for
  ingredient lookup. These bounds include the maximum clipped/JSON-escaped
  prompt and completion. Reservations are not refunded, even on provider errors,
  malformed output, missing usage reports, or timeouts. This intentionally
  favors a hard ceiling over maximizing available quota.
- Provider automatic retries are disabled. Completion limits are 1,600 for
  meal planning and 700 for ingredient lookup, with a 30-second request timeout.
- Global, IP, and client concurrency slots are acquired under a PostgreSQL
  transaction lock. Slots release in `finally`, with a 60-second expiry to recover
  after process failure. Expiry exceeds the configured provider timeout.
- No in-memory limiter is used as the spending boundary. All server instances
  **must use the same PostgreSQL database and signing secret**. A database or
  signing failure denies billable operations rather than allowing them through.
- Schema definitions are included in `@workspace/db`. The guard also creates
  its three tables on first use if absent, so a missing migration cannot expose
  unprotected routes. Database permissions must permit this initialization;
  otherwise the routes fail closed.

## Configuration

`SESSION_SECRET` must be a stable server-only secret of at least 16 characters.
Never put it or provider credentials in `EXPO_PUBLIC_*` values.

The following positive integer environment variables override the defaults.
Invalid values stop startup instead of silently removing a limit.

| Variable | Default |
| --- | ---: |
| `AI_CHALLENGE_IP_10M_REQUESTS` | 20 |
| `AI_GLOBAL_HOURLY_REQUESTS` | 60 |
| `AI_GLOBAL_HOURLY_TOKENS` | 120000 |
| `AI_GLOBAL_DAILY_REQUESTS` | 300 |
| `AI_GLOBAL_DAILY_TOKENS` | 500000 |
| `AI_IP_10M_REQUESTS` | 8 |
| `AI_IP_10M_TOKENS` | 20000 |
| `AI_IP_DAILY_REQUESTS` | 30 |
| `AI_IP_DAILY_TOKENS` | 60000 |
| `AI_CLIENT_DAILY_REQUESTS` | 25 |
| `AI_CLIENT_DAILY_TOKENS` | 50000 |
| `AI_MAX_GLOBAL_CONCURRENCY` | 5 |
| `AI_MAX_PER_IP_CONCURRENCY` | 2 |
| `AI_MAX_PER_CLIENT_CONCURRENCY` | 2 |

Quotas use fixed UTC hour/day and ten-minute windows. Every applicable request
**and** token limit must pass. Limits are total-token ceilings rather than dollar
budgets: choose them against the configured model's pricing. Input/token bound
changes or enabling retries require revisiting reservations. Normal requests and
errors consume the reserved allowance, so token limits may bind before request
limits. Global exhaustion returns 503; caller-specific throttles return 429.
Capacity/quota responses include `Retry-After`.

`TRUSTED_PROXY_CIDRS` optionally contains comma-separated known reverse-proxy
addresses/CIDRs. By default forwarded headers are **not** trusted; users behind an
unconfigured proxy share its IP limits. Configure only infrastructure-controlled
addresses that overwrite forwarded client headers, never `0.0.0.0/0`, `::/0`, a
hop count, or arbitrary caller-provided values. Global ceilings do not depend on
IP identification.

## Regression checks

Run `pnpm --filter @workspace/api-server run test:ai` with a development database
and the existing server secrets configured. Tests create and drop a disposable
PostgreSQL schema, stub the provider, and make no paid AI calls.
Run `pnpm run typecheck` for shared types, API, and mobile client checks.
