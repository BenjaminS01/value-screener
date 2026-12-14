# Design: guest access links (2026-12-13)

Status: approved by the user on 2026-12-13. Size: small project, own branch `feature/access-links`.

## Why

Visitors must log in to see the showcase, which is probably too much effort for them. The user wants to send each
invited guest an own link that logs them in without username and password.

## Goals

- One link per guest, created by the admin right before inviting that person.
- A guest sees exactly what a USER sees today (held stocks without quantities/prices, research, investment theses,
  deep-analysis button with daily limit). Read-only.
- Each link can be revoked on its own; the admin sees when it was last used.

## Non-goals / anti-goals

- No public area without login.
- A link never grants ADMIN rights (user decision). The role is fixed to USER in code: no role field in the store,
  no role choice on the admin page. The admin keeps logging in with username and password only.
- No change to the existing USER accounts in SSM (`AccountRegistry`).
- No person names stored: the label names an organisation or purpose. Public texts never name usernames, exact limits
  or internal names.

## Constraints

- Accepted by the user: a link may be forwarded.
- Same session/cookie/CSRF setup as the password login (`AuthController.login`: `ChangeSessionIdAuthenticationStrategy`,
  `HttpSessionSecurityContextRepository`, new CSRF token, `LoginAudit`, `LoginAttemptGuard` IP throttle, 2 h idle).
- Rights depend only on the role (`SecurityConfig`, `DeepAnalysisController.roleOf`); daily limit counts per
  session name (`UsageLimiter`). One internal session name per link gives one limit per link.
- DynamoDB table already has TTL on attribute `ttl` (`infra/data/dynamodb.tf`): no AWS change needed.
- Privacy policy: every text change in both languages (`DatenschutzPage.tsx`).

## Approaches

- **A (chosen): link code exchanged for a normal session.** Random code in the link, only its SHA-256 hash stored;
  backend checks it and creates a normal USER session. Per-link revoke and "last used", no redeploy.
- B (rejected): a real USER account per guest. Needs an SSM change and redeploy for every guest, and puts passwords
  into links.
- C (rejected): signed links without storage. No revoke per link, no "last used".

## Design

- **Link:** `https://<app>/?access=<random code>`. The frontend posts the code once to a new backend endpoint and
  removes it from the address bar (`history.replaceState`). Backend checks hash, expiry and revocation, then creates
  a USER session. Reusable until expiry. The login IP throttle applies.
- **Already logged in as admin:** the link is not redeemed; the admin session stays.
- **Invalid link:** login page with the note "Dieser Zugangslink ist nicht mehr gültig." / "This access link is no
  longer valid."
- **Guest display:** header shows "Gast" / "Guest". The label is visible only to the admin.
- **Admin page "Zugangslinks"** (ADMIN only): label + validity (default 30 days, max 90) → "Erstellen" → link shown
  once to copy. List with label, valid until, last used, "Widerrufen".
- **Stored** (same table): code hash, label, created, valid until, last used, `ttl` = valid until. Revoked links
  are deleted at once.
- **Audit:** every link use logged with link id + IP (14 days), like the password login.
- **Privacy policy:** new paragraph in German and English.

## Tasks (rough)

1. Store + redeem endpoint
2. Admin API (create, list, revoke)
3. Frontend redeem + invalid-link note + guest display
4. Admin page
5. Privacy policy paragraph (both languages)

## Left to the builder

Endpoint paths, item key layout in the table, code length (at least 128 bits of randomness), internal session name
format per link, exact UI layout of the admin page.
