# Handoff: guest access links done (2026-12-14)

For a new Claude session. This file replaces `2026-12-13-access-links-handoff.md` as entry point.

## Where we stand

- Guest access links are **live** since 2026-12-15 (PR #13, tag `v3.5.0`, deploy green, live check by the user
  passed). Details: `PROJECT-STATUS.md` (top section), spec `docs/superpowers/specs/2026-12-13-access-links-design.md`,
  plan `docs/superpowers/plans/2026-12-14-access-links.md`.
- Use: as admin open "Access links", create a link per guest (label = organisation or purpose, never a person's
  name), send it; revoke it when no longer needed.

## Next (backlog, user picks)

- Deferred minors of the access links (list in `PROJECT-STATUS.md`), e.g. a test for 503 on the link endpoint,
  copy confirmation and "Revoke" guard on the admin page.
- Older backlog: deferred minors of the showcase polish, cleanup plan (persistence/groups), viewer TLS minimum (needs
  an own domain), CloudFront flat-rate plan with WAF, later features (quarterly reports, AI chat, in-app deep
  analysis replacing the local research skill).

## Working mode (binding, unchanged)

Simple German, exactly one user step per message, Claude writes only inside the project directory, the user does
all git operations (push and PR on GitHub by themselves), no AWS change without an explicit go, secrets and personal
data never in chat output to services or in the repo. Public texts never name usernames, exact limits or internal
names. In the repo, commits and PRs never say who the guests are or name target countries/regions: use "guest" /
"visitor" / "Besucher". Every privacy policy change goes into both language versions. Brainstorming → short design
doc → plan → execution (subagent-driven worked well: implementers do not commit, the user commits after each
reviewed task).

## Deutsche Kurzfassung

Die Zugangslinks für Gäste sind seit `v3.5.0` live und von dir getestet. Als Nächstes wählst du aus dem Backlog.
