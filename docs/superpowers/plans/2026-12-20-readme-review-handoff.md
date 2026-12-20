# Handoff: README review (2026-12-20)

For a new Claude session. Replaces `2026-12-20-clickable-tiles-handoff.md` as entry point (larger click areas are
done and live as `v3.6.0`, commit `42927e2`).

## What the user wants

Look at `README.md` together and see what can be improved. Open-ended: no fixed list yet. Start by reading it with the
user, propose improvements, agree on scope before editing (small changes stay small, see working mode).

## Starting points found (2026-12-20, not yet discussed with the user)

- **Audience:** the README is written in English for showcase visitors (since the `v3.3.0` rewrite): features,
  research flow and architecture as Mermaid, security in general terms, built vs. roadmap, screenshots, developer
  part. 403 lines; the developer part (`# Development`, from line ~239) is about as long as the showcase part.
- **Screenshots** in `docs/images/` date from 2026-11-27. They predate the research chevron, the blue hover and the
  clickable tiles (`v3.6.0`), and the deferred minor from `v3.3.0` is still open: the portfolio screenshot shows a
  German date placeholder, a cut-off "Log out" and "admin". New screenshots are taken by the user.
- **Stale example:** the deploy example in "Build and deploy" (~line 391) still uses `v3.3.0`; current is `v3.6.0`.
- **Old deferred minor:** the roles table mentions rough account counts (public texts should not name exact limits or
  counts, see working mode).
- **Ideas from earlier sessions:** an architecture image (in addition to or instead of the Mermaid diagram), OpenAPI
  docs. Both are separate items; only touch them if the user wants.
- The "Built and roadmap" table could gain the newest live items (own domain, clickable UI is too small to list).

## Small open item (not asked for)

Selecting text in a clickable start tile or guest portfolio row triggers navigation (mouseup counts as click). A
`window.getSelection()` guard would fix it. Only if the user wants it.

## Working mode (binding, unchanged)

Simple German, exactly one user step per message, Claude writes only inside the project directory, the user does
all git operations (Claude gives the commands), no AWS change without an explicit go, no personal data in the repo
(the real domain only in gitignored `terraform.tfvars`; README uses `<domain>`). Neutral wording ("guest" /
"visitor"). Public texts never name usernames, exact limits or internal names. Keep small changes small. A README-only
change needs no `v*` tag (no deploy).

## Deutsche Kurzfassung

Nächste Sitzung: README gemeinsam durchgehen und verbessern. Ansatzpunkte: veraltete Screenshots (vor `v3.6.0`,
Portfolio-Bild mit Mängeln), Deploy-Beispiel noch mit `v3.3.0`, Rollentabelle mit ungefähren Kontozahlen,
Entwicklerteil sehr lang, eventuell Architekturbild. Erst mit dem Nutzer den Umfang klären, dann ändern.
