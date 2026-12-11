import { Router, type IRouter } from "express";

const router: IRouter = Router();

const LG_API_BASE = "https://api2.launchgood.com";

const ALLOWED_CATEGORIES = new Set([
  "food-water",
  "mosque-community",
  "education",
  "women",
  "orphans",
  "refugee",
  "emergency-relief",
  "health",
  "creative",
  "qurbani",
  "other",
]);

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getLaunchGoodToken(): Promise<string> {
  const clientId = process.env.LG_CLIENT_ID;
  const clientSecret = process.env.LG_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    const err = new Error("LG_NOT_CONFIGURED");
    err.name = "NotConfiguredError";
    throw err;
  }

  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const resp = await fetch(`${LG_API_BASE}/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope: "campaigns:read",
    }),
  });

  if (!resp.ok) {
    throw new Error(`LG_TOKEN_FAILED_${resp.status}`);
  }

  const data = (await resp.json()) as { access_token: string; expires_in?: number };
  const expiresInMs = (data.expires_in ?? 900) * 1000;
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + expiresInMs,
  };
  return data.access_token;
}

interface LaunchGoodCampaignRaw {
  id: string;
  name: string;
  url: string;
  tagline?: string | null;
  location?: string | null;
  country?: string | null;
  categories?: string[];
  zakatVerified?: boolean;
  fundedPercentage?: number;
  creatorName?: string | null;
  organization?: { id: string; name: string } | null;
}

router.get("/charity", async (req, res) => {
  try {
    const zakatVerified = req.query.zakatVerified !== "false";
    const category =
      typeof req.query.category === "string" && ALLOWED_CATEGORIES.has(req.query.category)
        ? req.query.category
        : undefined;
    const country =
      typeof req.query.country === "string" && /^[A-Z]{2}$/.test(req.query.country.toUpperCase())
        ? req.query.country.toUpperCase()
        : undefined;

    const params = new URLSearchParams({ limit: "20" });
    if (zakatVerified) {
      params.set("zakatVerified", "true");
    }
    if (category) {
      params.set("categories", category);
    }
    if (country) {
      params.set("countries", country);
    }

    const fetchCampaigns = async (token: string) =>
      fetch(`${LG_API_BASE}/campaigns?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

    let token = await getLaunchGoodToken();
    let resp = await fetchCampaigns(token);

    if (resp.status === 401) {
      cachedToken = null;
      token = await getLaunchGoodToken();
      resp = await fetchCampaigns(token);
    }

    if (!resp.ok) {
      req.log.warn({ status: resp.status }, "LaunchGood campaigns upstream error");
      res.status(502).json({ error: "Charity campaigns are temporarily unavailable." });
      return;
    }

    const json = (await resp.json()) as { data?: LaunchGoodCampaignRaw[] };
    const campaigns = (json.data ?? []).map((c) => {
      const orgName = c.organization?.name || c.creatorName || "LaunchGood Campaign";
      const fallbackTagline = [
        c.location || c.country,
        typeof c.fundedPercentage === "number" ? `${c.fundedPercentage}% funded` : null,
      ]
        .filter(Boolean)
        .join(" · ");

      return {
        id: String(c.id),
        title: c.name,
        organization: orgName,
        tagline: c.tagline || fallbackTagline || "Verified Ramadan giving campaign",
        url: c.url,
        country: c.country ?? null,
        categories: c.categories ?? [],
        zakatVerified: Boolean(c.zakatVerified),
        fundedPercentage: c.fundedPercentage ?? 0,
      };
    });

    res.json({ campaigns });
  } catch (err) {
    if (err instanceof Error && err.name === "NotConfiguredError") {
      res.status(501).json({ error: "LaunchGood API credentials are not configured yet." });
      return;
    }
    req.log.error({ err }, "Failed to fetch LaunchGood campaigns");
    res.status(502).json({ error: "Could not load charity campaigns right now." });
  }
});

export default router;
