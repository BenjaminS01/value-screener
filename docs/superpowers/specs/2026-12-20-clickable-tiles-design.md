# Design: larger click areas (2026-12-20)

Small frontend change. Handoff: `docs/superpowers/plans/2026-12-20-clickable-tiles-handoff.md`.

## Intent

Today navigation only works when the click hits the text exactly. Visitors should be able to click the whole tile or
row, and see where they can click (also on the phone, where there is no hover).

## Goals

1. **Start page (signed in only):** the whole bordered card "Portfolio" / "Research" navigates to that page. "Tech"
   stays plain. Before login (the same component on the login page) nothing is clickable. Look unchanged apart from a
   pointer cursor.
2. **Portfolio, guest rows:** a click anywhere in the row opens the research detail. Look unchanged apart from a
   pointer cursor.
3. **Research overview:** click behaviour stays as it is (each stock row is already a full-width button). The row gets
   a visible cue: a chevron "›" at its right end (also in the narrow phone layout), plus a short grey background on
   tap (`:active`) and the existing hover background on desktop.

4. **Stronger hover (user decision 2026-12-20):** research rows (hover and `:active`) and table rows
   (`tbody tr:hover`, all tables incl. admin) use `var(--accent-soft)` (#e6f0f8) instead of the barely visible
   `#f9fafb`. Start tiles get only the pointer cursor, no hover change.

## Non-goals

- Admin portfolio rows stay unchanged (only the owner sees them; user decision 2026-12-20).
- Research cards with several stocks do not become clickable as a whole; heading stays plain.
- No chevron in the portfolio table (look stays the same there).

## Constraints

- Keyboard and screen readers keep working: the existing button stays in each row/tile; the chevron is
  `aria-hidden`.
- No other visual change than the cursor, the chevron and the hover colour.

## Approaches

- **Click handler on the card / row, real button kept inside (chosen).** Keeps semantics and look; the outer handler
  is for the mouse/touch, the inner button for keyboard and screen readers.
- Turn the whole card or row into one button / link: changes default styles and is invalid for a `<tr>`.
- Stretched-link CSS overlay: works without JS but adds positioning tricks for a three-element change.

For the research overview the user chose a visual cue instead of a larger click area: chevron over a hover-only effect,
because hover does not exist on the phone.

## Left to the builder

- `ProjectOverview` gets an optional `navigate` prop; `StartPage` receives it from `App.tsx`. On the tiles a button
  without own styling inside the `h2` keeps keyboard access; the card's click must not fire twice when that button is
  clicked.
- Tests first with Vitest / Testing Library next to each component.
