# Threat Model

## Project Overview

Ramadan Companion is an Expo/React Native TypeScript app with a local-first mobile client and a small Express API service. User planning data is stored on-device. The API serves nearby listings, charity campaigns, Quran Foundation content, and AI-generated meal/ingredient responses. Replit artifact configuration defines production services for the mobile static server and API. No deployment is currently reported by deployment metadata.

## Assets

- **On-device user data** — prayer and location preferences, deeds, family locations/names, and Qada/fidya tracking. Exposure or tampering would affect personal privacy and app state.
- **Provider credentials** — OpenAI integration, Quran Foundation, LaunchGood and database credentials are server-side environment secrets. Exposure may enable provider-account or database abuse.
- **Listing records and API availability** — nearby listing contents and the availability/cost of the external API relays matter to users and service operators.
- **Third-party content and responses** — externally sourced campaign/verse/AI text is untrusted until safely processed and displayed.

## Trust Boundaries

- **Mobile client to API** — requests, location coordinates, filters, and AI prompt fields are attacker-controlled. There is no user identity or account boundary in the current product.
- **API to database and external providers** — server credentials grant access to database and provider APIs; outbound requests must remain fixed to trusted provider origins.
- **Internet to static mobile server** — public HTTP paths are used to serve only the generated static build and the landing page; request paths and forwarded headers are untrusted.
- **Mobile local storage boundary** — AsyncStorage is device-local and not a server-side authorization mechanism. Stored user state should not be treated as a secret vault.

## Scan Anchors

- API entrypoint and middleware: `artifacts/api-server/src/app.ts`, `src/index.ts`; public handlers in `src/routes/`.
- Static server and build: `artifacts/mobile/server/serve.js`, `server/templates/landing-page.html`, `scripts/build.js`.
- Mobile state and API calls: `artifacts/mobile/context/AppContext.tsx`, `artifacts/mobile/lib/api.ts`, `app/`.
- DB schema: `lib/db/src/schema/listings.ts`; integrations: `lib/integrations-openai-ai-server/src/`.
- `artifacts/mockup-sandbox/` is design-preview tooling and not production unless separately demonstrated.

## Threat Categories

### Spoofing and Elevation of Privilege

The app intentionally has no accounts and its product APIs expose public content, so there is no user/tenant authorization boundary today. Any future private data or privileged operation must introduce server-verified identity and object-level authorization; client-side state cannot establish authority. Provider credentials must remain server-side.

### Tampering

Coordinates, filters, and AI prompts arrive from untrusted clients. The server must validate/normalize them and must not accept client-supplied roles, ownership, or payment state. AI output and provider data must be treated as untrusted content.

### Information Disclosure

Device-local personal planning and family/location details should not be transmitted except where the user explicitly invokes a network-backed feature. Public API responses should contain only intended public listing/content fields; logs must not capture prompts or secrets.

### Denial of Service and Financial Abuse

Public API routes can trigger database reads and paid provider calls. They must enforce bounded inputs, meaningful rate limits/quotas, and bounded upstream work so unauthenticated callers cannot create disproportionate cost or service exhaustion.

### Security Misconfiguration and Injection

Static serving must confine reads to generated static assets. Host/forwarded headers must not become executable HTML or script content. External requests must use fixed, trusted HTTPS origins with certificate verification intact, and browser/client output must use safe text rendering.
