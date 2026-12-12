---
name: Anonymous AI protection
description: Why anonymous AI verification and conservative provider accounting were chosen instead of a new login flow.
---

Keep AI abuse hardening separate from introducing account or payment flows.
Anonymous proof-of-work is an abuse-cost challenge, not verified identity or
premium entitlement; global shared quotas must remain authoritative even when
clients obtain new pseudonymous tokens.

**Why:** The security task explicitly prioritized hardening over new product
flows. The existing mobile experience did not have server-authenticated users.
Adding an account flow solely to close resource abuse would unnecessarily change
the product experience.

**How to apply:** Future changes must not treat local premium flags, signed
anonymous client tokens, or proof-of-work as authentication. Keep conservative
pre-call accounting unless a replacement can still bound provider usage when
timeouts occur or the provider omits usage reports.
