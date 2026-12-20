# Handoff: larger click areas (2026-12-20)

For a new Claude session. Replaces `2026-12-15-custom-domain-handoff.md` as entry point (own domain is live, see
`PROJECT-STATUS.md`).

## What the user wants

A very small frontend change. **The look stays exactly the same.** Today navigation only works when the click hits
the text exactly; clicking elsewhere on a tile or row does nothing.

1. **Start page:** the tiles "Portfolio" and "Research" navigate to their pages, **only when signed in**.
2. **Portfolio:** the whole row of a holding opens the research detail, not only the company name.

## Findings from the code (2026-12-20)

- Tiles are in `frontend/src/components/ProjectOverview.tsx` (plain `div.card`, no navigation, no props). The
  component is also shown **before login**, so it needs an optional navigate callback (or similar) that is only
  passed when signed in; without it the tiles stay plain text. The third tile "Tech" stays non-clickable.
- Navigation is the `View` / `Navigate` type in `frontend/src/navigation.ts`; `App.tsx` passes `setView`.
- Portfolio guest rows: `frontend/src/pages/PortfolioPage.tsx` ~84-95, a `<tr>` with a `btn-link` button on the
  name only. Admin rows: `frontend/src/components/AdminPositionRow.tsx` with action buttons (edit/delete etc.):
  a row click must **not** fire when those buttons or inputs are used. Decide whether admin rows get the change too.
- Research overview uses a `stock-row` button per stock (`ResearchOverviewPage.tsx` ~80-96), but the user reports
  that only the line with the name is clickable, not the whole entry/tile. Likely the button only spans its text
  (CSS width/padding of `.stock-row`). **3. Research overview (clarified by the user 2026-12-20):** for the user a
  "tile" is the whole bordered card, i.e. the section card with its heading (e.g. a group "Holding Companies" with
  one stock below). Clicking anywhere in that card should open the stock. **Open question for the new session:** what
  happens when a card holds several stocks (one card cannot open several). Proposal to discuss: a card with exactly
  one stock opens it on any click; with several, each entry's full area (to the card edges) is clickable.
- Keep keyboard access and screen readers working (a real button/link stays focusable); add only cursor/hover CSS
  that does not change the visual design.

## Next step

Short brainstorming (the user asked for a small change: show the change whole, get a yes), then test-first
(Vitest/Testing Library tests exist next to each component), small enough to do directly on `main` or a short
branch, the user decides. Frontend changes go live via a new `v*` tag.

## Working mode (binding, unchanged)

Simple German, exactly one user step per message, Claude writes only inside the project directory, the user does
all git operations, no AWS change without an explicit go, no personal data in the repo (the real domain only in
gitignored `terraform.tfvars`). Neutral wording ("guest" / "visitor"). Keep small changes small.

## Deutsche Kurzfassung

Nächste kleine Änderung: Kacheln „Portfolio“ und „Research“ auf der Startseite sollen (nur angemeldet) als Ganzes
klickbar sein, im Portfolio die ganze Zeile einer Position, in der Research-Übersicht die ganze umrandete Kachel (mit
Überschrift) statt nur der Zeile mit dem Namen. Offen: was passiert, wenn eine Kachel mehrere Aktien enthält. Optik bleibt gleich. Bei den Admin-Zeilen dürfen die
Aktions-Buttons nicht versehentlich weiterleiten.
