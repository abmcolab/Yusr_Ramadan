import { Router, type IRouter, type Request, type Response } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  acquireAiConcurrencyLease,
  issueAiChallenge,
  releaseAiConcurrencyLease,
  reserveAiQuota,
  verifyAndConsumeAiChallenge,
} from "../lib/aiGuard";

const router: IRouter = Router();

const MODEL = "gpt-6.1-sol";
const OPENAI_TIMEOUT_MS = 30_000;

const MEAL_PLAN_MAX_COMPLETION_TOKENS = 1600;
// Reserve an upper bound, including UTF-8 prompt bytes and completion tokens.
// Never refund errors/timeouts: the provider may already have processed them.
const MEAL_PLAN_RESERVED_TOKENS = 8000;

const HALAL_CHECK_MAX_COMPLETION_TOKENS = 700;
const HALAL_CHECK_RESERVED_TOKENS = 3500;

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

router.get("/ai/challenge", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const issued = await issueAiChallenge(req);
  if (!issued.ok) {
    if (issued.retryAfterSec) {
      res.setHeader("Retry-After", String(issued.retryAfterSec));
    }
    res.status(issued.status).json({ error: issued.error });
    return;
  }
  res.json(issued.challenge);
});

async function withAiProtection(
  req: Request,
  res: Response,
  reservedTokens: number,
  handler: () => Promise<void>,
): Promise<void> {
  const challengeResult = await verifyAndConsumeAiChallenge(req);
  if (!challengeResult.ok) {
    res.status(challengeResult.status).json({ error: challengeResult.error });
    return;
  }

  const { ipHash, clientHash } = challengeResult;

  const leaseResult = await acquireAiConcurrencyLease({ ipHash, clientHash });
  if (!leaseResult.ok) {
    res.setHeader("Retry-After", String(leaseResult.retryAfterSec));
    res.status(leaseResult.status).json({ error: leaseResult.error });
    return;
  }

  try {
    const quotaResult = await reserveAiQuota({
      ipHash,
      clientHash,
      reservedTokens,
    });
    if (!quotaResult.ok) {
      if (quotaResult.retryAfterSec) {
        res.setHeader("Retry-After", String(quotaResult.retryAfterSec));
      }
      res.status(quotaResult.status).json({ error: quotaResult.error });
      return;
    }

    await handler();
  } finally {
    await releaseAiConcurrencyLease(leaseResult.leaseId);
  }
}

router.post("/ai/meal-plan", async (req, res) => {
  const diet = sanitizeText(req.body?.diet, 80) || "Balanced";
  const allergies = sanitizeText(req.body?.allergies, 160) || "None";
  const budget = sanitizeText(req.body?.budget, 40) || "Moderate";
  const cuisine = sanitizeText(req.body?.cuisine, 80) || "Global";
  const pantry = sanitizeText(req.body?.pantry, 300);

  await withAiProtection(req, res, MEAL_PLAN_RESERVED_TOKENS, async () => {
    try {
      const completion = await openai.chat.completions.create(
        {
          model: MODEL,
          max_completion_tokens: MEAL_PLAN_MAX_COMPLETION_TOKENS,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are a practical Ramadan meal planner. Return ONLY valid JSON with keys `days` and `groceries`. " +
                "`days` must be an array of exactly 7 objects: { \"day\": \"Day 1\"..\"Day 7\", \"suhur\": \"short practical meal\", \"iftar\": \"short practical meal\" }. " +
                "`groceries` must be a deduplicated array of 15 to 28 objects needed to cook the week's plan: { \"item\": \"ingredient name + rough quantity\", \"category\": \"Produce\" | \"Protein\" | \"Pantry & Grains\" | \"Dairy & Other\" }. " +
                "Do NOT include any prices. Keep meals halal-friendly (no pork or alcohol) and strictly respect allergies and diet.",
            },
            {
              role: "user",
              content: JSON.stringify({
                diet,
                allergies,
                budget,
                cuisine,
                pantryItemsToUse: pantry || "None specified",
              }),
            },
          ],
        },
        { timeout: OPENAI_TIMEOUT_MS, maxRetries: 0 },
      );

      const raw = completion.choices[0]?.message?.content ?? "";
      const parsed = JSON.parse(raw) as {
        days?: Array<{ day?: string; suhur?: string; iftar?: string }>;
        groceries?: Array<{ item?: string; category?: string }>;
      };

      const days = Array.isArray(parsed.days)
        ? parsed.days.slice(0, 7).map((d, idx) => ({
            day: typeof d.day === "string" && d.day.trim() ? d.day.trim() : `Day ${idx + 1}`,
            suhur: typeof d.suhur === "string" ? d.suhur.trim() : "",
            iftar: typeof d.iftar === "string" ? d.iftar.trim() : "",
          }))
        : [];

      const validCategories = new Set([
        "Produce",
        "Protein",
        "Pantry & Grains",
        "Dairy & Other",
      ]);

      const groceries = Array.isArray(parsed.groceries)
        ? parsed.groceries
            .filter((g) => typeof g?.item === "string" && g.item.trim().length > 0)
            .slice(0, 40)
            .map((g) => ({
              item: g.item!.trim(),
              category: validCategories.has(g.category ?? "")
                ? (g.category as "Produce" | "Protein" | "Pantry & Grains" | "Dairy & Other")
                : "Pantry & Grains",
            }))
        : [];

      if (days.length === 0) {
        res.status(502).json({ error: "Could not generate a meal plan right now." });
        return;
      }

      res.json({ days, groceries });
    } catch {
      // Do NOT log request or response content
      res.status(502).json({ error: "Meal planner is temporarily unavailable." });
    }
  });
});

router.post("/ai/halal-check", async (req, res) => {
  const dish = sanitizeText(req.body?.dish, 120);
  if (!dish) {
    res.status(400).json({ error: "Please enter a dish name." });
    return;
  }

  await withAiProtection(req, res, HALAL_CHECK_RESERVED_TOKENS, async () => {
    try {
      const completion = await openai.chat.completions.create(
        {
          model: MODEL,
          max_completion_tokens: HALAL_CHECK_MAX_COMPLETION_TOKENS,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are a neutral culinary ingredient reference. Never issue religious rulings, halal/haram verdicts, or judgements. " +
                "Given a dish name, return ONLY valid JSON with two keys: " +
                "`typicalIngredients` (array of 5-12 common ingredients in traditional/restaurant versions of the dish) and " +
                "`flags` (array of objects ONLY if the dish commonly or sometimes uses any of these four categories: " +
                "\"alcohol\" for alcohol-based cooking ingredients like wine, mirin, sake, beer batter, rum/vanilla extract; " +
                "\"gelatin\" for gelatin in desserts/glazes/jellies; " +
                "\"lard\" for lard or animal shortening in pastries/beans/crusts; " +
                "\"pork\" for pork products like bacon, ham, pancetta, pepperoni, pork stock/broth). " +
                "Each flag object must be: { \"category\": \"alcohol\" | \"gelatin\" | \"lard\" | \"pork\", \"ingredient\": \"short name\", \"note\": \"one short neutral phrase on why to check\" }. " +
                "If none of those four categories apply, return `flags: []`.",
            },
            {
              role: "user",
              content: dish,
            },
          ],
        },
        { timeout: OPENAI_TIMEOUT_MS, maxRetries: 0 },
      );

      const raw = completion.choices[0]?.message?.content ?? "";
      const parsed = JSON.parse(raw) as {
        typicalIngredients?: unknown[];
        flags?: Array<{ category?: string; ingredient?: string; note?: string }>;
      };

      const typicalIngredients = Array.isArray(parsed.typicalIngredients)
        ? parsed.typicalIngredients
            .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
            .slice(0, 15)
            .map((x) => x.trim())
        : [];

      const allowedCats = new Set(["alcohol", "gelatin", "lard", "pork"]);
      const flags = Array.isArray(parsed.flags)
        ? parsed.flags
            .filter(
              (f) =>
                typeof f?.category === "string" &&
                allowedCats.has(f.category) &&
                typeof f?.ingredient === "string" &&
                f.ingredient.trim().length > 0,
            )
            .slice(0, 10)
            .map((f) => ({
              category: f.category as "alcohol" | "gelatin" | "lard" | "pork",
              ingredient: f.ingredient!.trim(),
              note: typeof f.note === "string" ? f.note.trim() : "",
            }))
        : [];

      res.json({ typicalIngredients, flags });
    } catch {
      // Do NOT log request or response content
      res.status(502).json({ error: "Ingredient lookup is temporarily unavailable." });
    }
  });
});

export default router;
