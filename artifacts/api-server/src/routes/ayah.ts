import { Router, type IRouter } from "express";

const router: IRouter = Router();

interface QfEndpoints {
  oauthBase: string;
  apiBase: string;
  env: "production" | "prelive";
}

const QF_PROD: QfEndpoints = {
  oauthBase: "https://oauth2.quran.foundation",
  apiBase: "https://apis.quran.foundation",
  env: "production",
};

const QF_PRELIVE: QfEndpoints = {
  oauthBase: "https://prelive-oauth2.quran.foundation",
  apiBase: "https://apis-prelive.quran.foundation",
  env: "prelive",
};

const ALLOWED_TRANSLATIONS: Record<number, string> = {
  85: "M.A.S. Abdel Haleem",
  20: "Saheeh International",
  131: "Dr. Mustafa Khattab, The Clear Quran",
  149: "Fadel Soliman, Bridges",
};

let cachedToken: {
  token: string;
  expiresAt: number;
  endpoints: QfEndpoints;
} | null = null;

interface CachedAyah {
  verseKey: string;
  arabic: string;
  translation: string;
  translator: string;
  attribution: string;
  expiresAt: number;
}

const ayahCache = new Map<string, CachedAyah>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

async function tryQfToken(
  endpoints: QfEndpoints,
  scope: string
): Promise<{ access_token: string; expires_in?: number } | null> {
  const clientId = process.env.QF_CLIENT_ID!;
  const clientSecret = process.env.QF_CLIENT_SECRET!;
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const resp = await fetch(`${endpoints.oauthBase}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope,
    }),
  });

  if (resp.ok) {
    return (await resp.json()) as { access_token: string; expires_in?: number };
  }
  return null;
}

async function getQuranFoundationToken(): Promise<{
  token: string;
  endpoints: QfEndpoints;
}> {
  const clientId = process.env.QF_CLIENT_ID;
  const clientSecret = process.env.QF_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    const err = new Error("QF_NOT_CONFIGURED");
    err.name = "NotConfiguredError";
    throw err;
  }

  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return { token: cachedToken.token, endpoints: cachedToken.endpoints };
  }

  const order: QfEndpoints[] =
    process.env.QF_ENV === "prelive"
      ? [QF_PRELIVE, QF_PROD]
      : [QF_PROD, QF_PRELIVE];

  const scopes = ["content.quran.read content.translations.read", "content"];

  for (const endpoints of order) {
    for (const scope of scopes) {
      const data = await tryQfToken(endpoints, scope);
      if (data?.access_token) {
        const expiresInMs = (data.expires_in ?? 3600) * 1000;
        cachedToken = {
          token: data.access_token,
          expiresAt: Date.now() + expiresInMs,
          endpoints,
        };
        return { token: data.access_token, endpoints };
      }
    }
  }

  throw new Error("QF_TOKEN_FAILED");
}

const PRELIVE_FALLBACK_KEYS = [
  "2:183",
  "2:185",
  "2:186",
  "2:286",
  "2:152",
  "2:153",
  "2:201",
  "2:255",
  "2:261",
];

function cleanTranslationText(raw: string): string {
  return raw
    .replace(/<sup[^>]*>.*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

router.get("/ayah", async (req, res) => {
  try {
    const rawKey = typeof req.query.key === "string" ? req.query.key.trim() : "2:183";
    if (!/^\d{1,3}:\d{1,3}$/.test(rawKey)) {
      res.status(400).json({ error: "Invalid verse key." });
      return;
    }

    const reqTransId = Number(req.query.translationId ?? 85);
    const translationId = ALLOWED_TRANSLATIONS[reqTransId] ? reqTransId : 85;
    const cacheKey = `${rawKey}:${translationId}`;

    const hit = ayahCache.get(cacheKey);
    if (hit && Date.now() < hit.expiresAt) {
      res.json({
        verseKey: hit.verseKey,
        arabic: hit.arabic,
        translation: hit.translation,
        translator: hit.translator,
        attribution: hit.attribution,
      });
      return;
    }

    const clientId = process.env.QF_CLIENT_ID;
    if (!clientId || !process.env.QF_CLIENT_SECRET) {
      res.status(501).json({ error: "Quran Foundation API credentials are not configured yet." });
      return;
    }

    const fetchVerse = async (key: string, token: string, endpoints: QfEndpoints) =>
      fetch(
        `${endpoints.apiBase}/content/api/v4/verses/by_key/${encodeURIComponent(key)}?fields=text_uthmani&translations=${translationId}&translation_fields=resource_name`,
        {
          headers: {
            "x-auth-token": token,
            "x-client-id": clientId,
          },
        }
      );

    let effectiveKey = rawKey;
    let auth = await getQuranFoundationToken();
    let resp = await fetchVerse(effectiveKey, auth.token, auth.endpoints);

    if (resp.status === 401) {
      cachedToken = null;
      auth = await getQuranFoundationToken();
      resp = await fetchVerse(effectiveKey, auth.token, auth.endpoints);
    }

    // Prelive only serves Surahs 1-2; fall back deterministically to a Surah 2 verse if needed
    if (!resp.ok && auth.endpoints.env === "prelive") {
      const hash = rawKey.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      effectiveKey = PRELIVE_FALLBACK_KEYS[hash % PRELIVE_FALLBACK_KEYS.length];
      resp = await fetchVerse(effectiveKey, auth.token, auth.endpoints);
    }

    if (!resp.ok) {
      req.log.warn(
        { status: resp.status, env: auth.endpoints.env },
        "Quran Foundation verse upstream error"
      );
      res.status(502).json({ error: "Could not load today's verse right now." });
      return;
    }

    const json = (await resp.json()) as {
      verse?: {
        verse_key?: string;
        text_uthmani?: string;
        translations?: Array<{ text?: string; resource_name?: string }>;
      };
    };

    const verse = json.verse;
    if (!verse?.text_uthmani) {
      res.status(502).json({ error: "Unexpected response from Quran Foundation API." });
      return;
    }

    const firstTrans = verse.translations?.[0];
    const payload: CachedAyah = {
      verseKey: verse.verse_key ?? rawKey,
      arabic: verse.text_uthmani,
      translation: cleanTranslationText(firstTrans?.text ?? ""),
      translator: firstTrans?.resource_name ?? ALLOWED_TRANSLATIONS[translationId],
      attribution: "Quran.com / Quran Foundation",
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    ayahCache.set(cacheKey, payload);

    res.json({
      verseKey: payload.verseKey,
      arabic: payload.arabic,
      translation: payload.translation,
      translator: payload.translator,
      attribution: payload.attribution,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "NotConfiguredError") {
      res.status(501).json({ error: "Quran Foundation API credentials are not configured yet." });
      return;
    }
    req.log.error({ err }, "Failed to fetch Ayah of the day");
    res.status(502).json({ error: "Could not load today's verse right now." });
  }
});

export default router;
