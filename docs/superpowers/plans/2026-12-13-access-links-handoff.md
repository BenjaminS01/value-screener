# Handoff: guest access links (updated 2026-12-13, brainstorming: design proposal awaiting approval)

For a new Claude session. This file replaces `2026-11-27-showcase-polish-handoff.md` as entry point.
Live: `v3.4.0` (privacy policy + Impressum, checked by the user). Access links: nothing built yet, no spec yet.

## Next step

Show the user the **design proposal below** (it was sent once at the end of the last session; the user did not
answer it yet but moved to a new session). Ask what is wrong or missing. On "ja": write the short design doc
`docs/superpowers/specs/2026-12-13-access-links-design.md` (with an Approaches part: A chosen, B and C rejected,
reasons below), get approval, then `superpowers:writing-plans`. Own branch, e.g. `feature/access-links`.

## Why

Visitors must log in to see the showcase, which is probably too much effort for them. The user wants to send
**each invited guest an own link** that logs them in without username and password.

## Decided by the user

- One link per guest, created by the user right before inviting that person.
- A guest sees **exactly what a USER sees** today (held stocks without quantities/prices, research, investment
  theses, deep-analysis button with daily limit). Read-only.
- The user accepts that a link may be forwarded ("not much can break").
- **Approach A**: link code exchanged for a normal session. Rejected: B (real USER account per guest: SSM change and
  redeploy each time, passwords in links), C (signed links without storage: no per-link revoke, no last use).
- A public area was discussed and not chosen (saves no privacy work, makes portfolio and theses public, opens the
  deep-analysis button to everyone).

## Findings from the code (2026-12-13)

- Rights depend only on the role (`SecurityConfig`, `DeepAnalysisController.roleOf` reads authorities): a session
  with role USER gets the USER view without touching the pages.
- The daily limit counts per session name (`UsageLimiter`, `authentication.getName()`): one internal name per link
  gives a limit per link.
- The header shows "name (role)" (`App.tsx`, `user-chip`) → a guest's display name must be decided (proposal: "Guest").
- `AuthController.login` shows the session setup to copy: `ChangeSessionIdAuthenticationStrategy`,
  `HttpSessionSecurityContextRepository`, new CSRF token after login, `LoginAudit`, `LoginAttemptGuard` (IP throttle).
- Existing USER accounts in SSM (`AccountRegistry`) stay unchanged.

## Design proposal (Claude's, awaiting the user's approval)

- **Link:** `https://<app>/?access=<random code>`. The frontend posts the code once to a new backend endpoint and
  removes it from the address bar (`history.replaceState`). Backend checks SHA-256 hash, expiry and revocation,
  then creates a normal session with role USER (same session/cookie/CSRF setup as the password login, 2 h idle).
  Reusable until expiry. IP throttle of the login applies too.
- **Invalid link:** login page with the note "This access link is no longer valid."
- **Guest display:** header shows "Guest"; the label is only visible to the admin (Claude's call).
- **Admin page "Access links"** (ADMIN only): label (organisation or purpose, **not the person's name**) +
  validity (default 30 days, max 90) → "Create" → link shown **once** to copy; list with label, valid until, last
  used, "Revoke".
- **Stored** (DynamoDB, same table): code hash, label, created, valid until, last used. Expired links deleted via TTL,
  revoked ones deleted at once (Claude's call, data minimisation).
- **Audit:** every link use logged with link id + IP (14 days), like the password login.
- **Privacy policy:** new paragraph in **both** languages (`DatenschutzPage.tsx`).
- **Size:** small project, own branch, about 5 tasks: store + redeem endpoint, admin API, frontend redeem, admin
  page, privacy paragraph.

## Legal pages (done, for reference)

- Privacy policy written by Claude from code/infra facts (generator not usable: free version has gaps, licence only
  for business customers); reviewed in several rounds by the user's reviewer. German binding, English translation
  via toggle; **every text change goes into both versions.** Impressum German only. Claude gives no legal advice.
- Operator name, address and e-mail are **not in the repository** (user decision): `frontend/src/pages/operator.ts`
  reads `VITE_OPERATOR_*`, locally from `frontend/.env.local` (gitignored, template `.env.example`), in `deploy.yml`
  from the GitHub secrets `OPERATOR_NAME`, `OPERATOR_STREET`, `OPERATOR_CITY`, `OPERATOR_EMAIL`. A production build
  fails if one is missing; tests use dummy values (`vite.config.ts`).

## Working mode (binding, unchanged)

Simple German, exactly one user step per message, Claude writes only inside the project directory, the user does
all git operations (push and PR on GitHub by themselves), no AWS change without an explicit go, secrets and personal
data never in chat output to services or in the repo. Public texts never name usernames, exact limits or internal
names. Brainstorming → short design doc → plan → execution, as in earlier tasks.

Wording rule (user, 2026-12-13): in the repo, commits and PRs never say who the guests are or name target
countries/regions. Use "guest" / "visitor" / "Besucher".
