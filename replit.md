# Ramadan Companion ([APP_NAME])

A fast, lightweight, ad-free, offline-first Ramadan companion app built with Expo / React Native (TypeScript) and Expo Router.

## Project Brief (Source of Truth)

```
Build a cross-platform mobile app (iOS + Android) using Expo / React Native (TypeScript) with Expo Router. Working name: [APP_NAME]. First, save this entire brief to replit.md so later prompts can refer to it. Then build ONLY Phase 1 and stop.

PURPOSE: A fast, lightweight, ad-free Ramadan app for Muslims worldwide. It solves one problem: getting suhur/iftar timings exactly right for your location, and making daily Ramadan logistics (food, groceries, deeds, giving) easy. No clutter.

HARD RULES
- Privacy: all user data stays on-device (expo-sqlite or AsyncStorage). No accounts, no analytics, no ad SDKs, no tracking. Only the server calls listed in Phases 2-3 may leave the device, with no user identifiers and no logging of content.
- Lightweight: target app size under 20 MB. System fonts, no large images, no heavy or duplicate libraries, no bundled AI models. Reuse components.
- Do NOT add features, screens, libraries, docs, tests or onboarding beyond this brief. English only for now (keep UI strings in one file). Clean, fast, dark-mode-friendly UI. Don't loop on cosmetic polish; verify with one run per phase.
- Expo Go compatible only (no custom native modules). Use sensible defaults instead of asking me questions unless blocked.
- All third-party API keys live in Replit Secrets and are used only in server routes, never in the app.

NAVIGATION: 4 tabs - Today, Plan, Nearby, More.

PHASE 1 (free core, fully offline)
1. Today: large live countdown to the next suhur end or iftar, today's suhur/iftar/prayer times, current city. Compute times locally with the `adhan` npm package. Settings: calculation method, Asr school, high-latitude rule, location (expo-location, foreground and coarse only, or manual city search from a small bundled JSON of ~3,000 largest cities with name, country, lat, lng, IANA timezone; if you can't source it, seed ~100 cities and I'll replace the file).
2. Alarms/reminders: expo-notifications local scheduled notifications for suhur (user-set margin before suhur end), iftar and the five prayers, each toggleable, loud sound, high-importance Android channel. Schedule a rolling ~7 days ahead (iOS limits pending notifications) and reschedule on app open. No snooze.
3. Travel auto-switch: on app foreground, compare location/timezone to stored; if it moved significantly, recompute, reschedule and show a "Times updated for [city]" banner. Foreground only, no background location.
4. Qibla: compass screen (expo-sensors or expo-location heading + adhan Qibla bearing) with a calibration hint.
5. Deeds planner (rule-based, no AI): user picks goals (Quran pages/juz, charity, dhikr, tarawih, etc.); daily checklist and weekly view from a small local JSON of ~60 deeds tagged by category, effort and time of day. Quran goals use fixed counts (30 juz, 604 pages), no API.
6. Qada & fidya tracker: counters for missed fasts, mark made-up days, user-entered fidya amount per day and currency with a running total. No religious rulings.
Everything in Phase 1 works offline and persists locally. STOP after Phase 1 and summarize in 10 lines or fewer.

PHASE 2 (only when I ask): Nearby tab, charity, ayah of the day, tiny backend
- Server (Replit backend): table of listings {name, type: official_bazaar | subsidized | commercial | community_iftar, lat, lng, city, hours, date/time for iftars, sponsored boolean}. Seed ~20 sample rows.
- Nearby tab: one list UI with filter chips (Bazaars / Community iftars), sorted by distance, with an "Open in Maps" button (Linking, no map SDK). Query by coarse area, cache the last result locally. Sponsored listings show a "Featured" label and NEVER rank above official/subsidized ones. Official/subsidized listings are always free to appear.
- Charity screen (More tab): live data from the LaunchGood API via a server route. Filters: zakatVerified=true, optional category and country chips. Show title, organization, tagline and an "Open campaign" button using Linking. Cache the last result locally. Send only country/city-level location. Handle 501/errors with a friendly fallback. Never mix with sponsored bazaar listings.
- Ayah of the day (small card on Today tab): server route calls the Quran Foundation Content API (follow api-docs.quran.foundation for OAuth2 client-credentials auth and required headers). Pick the verse deterministically by date from a short local list of verse keys (e.g. 2:183, 2:185, 2:186, 94:5, 94:6, 3:139, 13:28, 65:3, 39:53, 97:3), fetch Arabic text plus the user's chosen translation (English default), show with attribution. Cache the result locally per day and server-side per verse. Do NOT bundle or redistribute Quran Foundation content in the app files or repository.
- Basic meal idea of the day: one general suggestion from a small local JSON.

PHASE 3 (only when I ask): Premium ("Ramadan Pass")
- Paywall screen and a local `isPremium` flag (stub; no real purchase yet).
- AI meal planner: server-side relay (LLM API key in Replit Secrets). Input: diet, allergies, budget, cuisine, optional pantry items. Output: suhur + iftar plan for the week. Rate-limited; do not log or store request content.
- Smart grocery list: generated from the plan, stored locally, checkbox UI, share as text. No price data.
- Halal ingredient flagger: user types a dish name; local keyword match plus an AI call (same relay) to list typical ingredients; show ONLY neutral "possible ingredients to check" for: alcohol-based cooking ingredients (wine, mirin, rum/vanilla extract), gelatin, lard, pork products. No rulings or judgement. One-line disclaimer.
- Faraway-family iftar view: user adds family members as (name, city from the bundled list); compute their suhur/iftar locally with a live countdown in their timezone. No accounts or sharing.

MONETIZATION (context; implement only the stub now): ad-free app. Free core + low-cost seasonal "Ramadan Pass" (regional pricing, giftable, later via native store billing) + labelled sponsored bazaar listings (business deals outside the app) + optional donation link.

DEFERRED (do not build): lock-screen widgets, true alarm APIs (AlarmKit/exact alarms), real in-app purchases, Iftar Share, crowd-sourced prices, snooze, Quran reader, recitation checking, AI religious Q&A, PayGood or other payment integrations.
```

## Run & Operate

- `pnpm run typecheck` — full typecheck across all packages
- Mobile app lives in `artifacts/mobile` (Expo / React Native + Expo Router)
- API server lives in `artifacts/api-server` (reserved for Phase 2+)

## Architecture decisions

- Phase 1 is 100% offline with all state persisted in AsyncStorage on-device.
- Prayer & Ramadan timings and Qibla bearings are computed locally via the `adhan` npm package.
- System fonts only (no bundled custom fonts or large images) to keep app size under 20 MB.
- All UI copy is centralized in one English strings file (`artifacts/mobile/constants/strings.ts`).
