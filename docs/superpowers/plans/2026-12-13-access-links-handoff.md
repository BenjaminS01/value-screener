# Handoff: guest access links + privacy policy (2026-12-13, brainstorming in progress)

For a new Claude session. This file replaces `2026-11-27-showcase-polish-handoff.md` as entry point. Showcase
polish is live with `v3.3.0` (checked by the user). Nothing is built yet for the topics below; no spec exists yet.

## Why

Visitors must log in to see the showcase, which is probably too much effort for them. The user wants to send
**each invited guest an own link** that logs them in without username and password.

## Decided by the user (in conversation)

- One link per guest, created by the user right before inviting that person.
- A guest sees **exactly what a USER sees** today (held stocks without quantities/prices, research, investment
  theses, deep-analysis button with daily limit). Read-only.
- The user accepts that a link may be forwarded ("not much can break").
- **Approach A** chosen ("klingt erstmal gut"): link code exchanged for a normal session.
- Order proposed by Claude, user agreed to continue: **first the privacy policy (Datenschutzerklärung), then the
  access links.**

## Approach A as proposed (Claude's proposals, not yet confirmed in detail)

- Link `https://<app>/?access=<random code>`; the frontend posts the code once to a new backend endpoint and removes
  it from the address bar (`history.replaceState`). Backend checks SHA-256 hash, expiry and revocation, then creates
  a normal session with role USER (same session/cookie/CSRF setup as the password login). Reusable until expiry.
  Daily limits count per link. Rate-limit the endpoint like the login.
- Stored per link (DynamoDB, same table, TTL): code hash, label, created, valid until, last used. **Label = organisation
  or purpose, not the person's name** (data minimisation).
- Admin page "Access links" in the app: label + validity (default 30 days) → create → copy link once; list with
  expiry and last use; revoke.
- Rejected: B (real USER account per guest: needs SSM change and redeploy each time, passwords in links),
  C (signed links without storage: no per-link revoke, no last use).
- Size: small project, own branch, about 4-5 tasks (backend, frontend, privacy text).

## Privacy policy

Status 2026-12-13: done in code. The generator (Dr. Schwenke) was not usable (free version has gaps, licence only
for business customers), so Claude wrote the text from the fact sheet; it is in `DatenschutzPage.tsx`. The user may
still change the contact e-mail. User decision: the page also has an English translation (toggle, German is
binding); every text change must be made in both versions. The Impressum stays German. Impressum filled in too. Operator name, address and e-mail are **not in the repository** (user decision):
`frontend/src/pages/operator.ts` reads `VITE_OPERATOR_*`, locally from `frontend/.env.local` (gitignored, template
`.env.example`), in `deploy.yml` from the GitHub secrets `OPERATOR_NAME`, `OPERATOR_STREET`, `OPERATOR_CITY`,
`OPERATOR_EMAIL`. A production build fails if one is missing; tests use dummy values (`vite.config.ts`). Open: paragraph on access links once they exist; a release
tag for the legal pages. Next: access links (approach A).

- Needed anyway: the app is live and already processes IPs (CloudFront, API Gateway, Lambda logs), the session
  cookie, usernames and the login audit log. `frontend/src/pages/DatenschutzPage.tsx` is still a draft placeholder;
  `ImpressumPage.tsx` still has placeholders too. Both stay **German**. Operator is in Germany, so GDPR applies
  regardless of where guests sit.
- Plan agreed in principle: (1) Claude writes a **fact sheet** from the code and infra: what data, where (AWS
  eu-central-1, CloudFront edges also outside the EU), retention (e.g. log groups 14 days, session idle 2 h, TTLs),
  cookies (technically necessary only, no banner), processors (AWS), external link (GitHub), no tracking.
  (2) The user feeds it into a privacy-policy generator (e.g. Dr. Schwenke or eRecht24) and optionally has a lawyer
  check it. (3) Claude puts the text into the page. Add a paragraph on access links once they exist.
- Claude gives no legal advice; say so when relevant.
- A public area was discussed and not chosen: it saves no privacy work, makes portfolio and theses publicly
  visible, and opens the deep-analysis button to everyone.

## Working mode (binding, unchanged)

Simple German, exactly one user step per message, Claude writes only inside the project directory, the user does
all git operations (push and PR on GitHub by themselves), no AWS change without an explicit go, secrets never in
chat or repo. Public texts never name usernames, exact limits or internal names. Brainstorming → short design doc
→ plan → execution, as in earlier tasks.

Wording rule (user, 2026-12-13): in the repo, commits and PRs never say who the guests are or name target
countries/regions. Use "guest" / "visitor" / "Besucher".
