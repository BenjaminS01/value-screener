# Larger Click Areas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Whole start tiles (signed in) and whole guest portfolio rows navigate; research rows show a chevron; hover
is clearly visible.

**Architecture:** The click handler sits on the outer element (card `div`, `tr`); the inner `button` keeps keyboard
and screen-reader access but has **no own `onClick`**: its click (mouse or Enter/Space) bubbles to the outer handler,
so navigation fires exactly once. Styling only via `styles.css`.

**Tech Stack:** React 18, TypeScript, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-clickable-tiles-design.md`

## Global Constraints

- Look unchanged apart from: pointer cursor, chevron in research rows, hover colour `var(--accent-soft)`.
- Admin portfolio rows (`AdminPositionRow.tsx`) unchanged in behaviour.
- Tiles not clickable before login (`LoginPage` renders `<ProjectOverview />` without `navigate`).
- The user does all git operations; Claude only gives the commands.
- Run tests from `frontend/`: `npx vitest run <file>`.

## Review Focus

- Clicking the inner button navigates exactly once (no double `navigate` call): pinned in Task 1 and Task 2.
- Keyboard: the inner button stays a focusable `button` with the same accessible name ("Portfolio", "Apple Inc.",
  "SAP SE …"): existing tests that find by role/name keep passing.
- Chevron is not read by screen readers (`aria-hidden="true"`), so the row button's name is unchanged: Task 3.
- Login page tiles stay plain (no buttons): Task 1.
- Unresearched portfolio position clicked on another cell still shows "Not researched yet": Task 2.

---

### Task 1: Clickable start tiles

**Files:**
- Modify: `frontend/src/components/ProjectOverview.tsx`, `frontend/src/pages/StartPage.tsx`,
  `frontend/src/App.tsx` (line ~147: `<StartPage navigate={setView} />`), `frontend/src/styles.css`
- Test: `frontend/src/components/ProjectOverview.test.tsx`, `frontend/src/pages/StartPage.test.tsx`

**Interfaces:**
- Produces: `ProjectOverview({ navigate }: { navigate?: Navigate })`, `StartPage({ navigate }: { navigate: Navigate })`

- [ ] **Step 1: Write the failing tests** in `ProjectOverview.test.tsx`:
  - `'without navigate the tiles are plain text'`: `render(<ProjectOverview />)`;
    `expect(screen.queryByRole('button')).not.toBeInTheDocument()`.
  - `'with navigate a click anywhere on a tile opens its page, once'`: `navigate = vi.fn()`; click the paragraph text
    `/personal portfolio/` → `toHaveBeenCalledWith({ name: 'portfolio' })`; click
    `screen.getByRole('button', { name: 'Research' })` → `toHaveBeenLastCalledWith({ name: 'research' })`;
    `expect(navigate).toHaveBeenCalledTimes(2)`.
  - `'the Tech tile is not clickable'`: with navigate, click text `/Java 21/` → `navigate` not called;
    `queryByRole('button', { name: 'Tech' })` is null.
  - In `StartPage.test.tsx` pass `navigate={vi.fn()}` and add: `getByRole('button', { name: 'Portfolio' })` exists.
- [ ] **Step 2:** `npx vitest run src/components/ProjectOverview.test.tsx src/pages/StartPage.test.tsx` → new tests FAIL.
- [ ] **Step 3: Implement.** A small inner `Tile` component (title, view, children) in `ProjectOverview.tsx`: with
  `navigate` it renders `<div className="card card--link" onClick={() => navigate(view)}>` and
  `<h2><button type="button" className="tile-link">{title}</button></h2>`; without, the current markup. CSS:
  `.card--link { cursor: pointer; }` and `.tile-link` inherits everything (`font: inherit; color: inherit;
  background: none; border: none; padding: 0; cursor: pointer;`, also on `:hover`), focus outline kept.
  Wire `navigate` through `StartPage` and `App.tsx`.
- [ ] **Step 4:** same command → PASS; then `npx vitest run` → all PASS.
- [ ] **Step 5: Commit** (user): `git add -- frontend/src && git commit -m "feat: clickable start tiles when signed in"`

### Task 2: Whole guest portfolio row

**Files:**
- Modify: `frontend/src/pages/PortfolioPage.tsx` (guest `<tr>`, ~line 88), `frontend/src/styles.css`
- Test: `frontend/src/pages/PortfolioPage.test.tsx`

**Interfaces:** consumes the existing `openPosition(isin: string)` in `PortfolioPage`.

- [ ] **Step 1: Write the failing tests:**
  - `'click on another cell of a guest row navigates once'`: `mockBackend(userRows)`, user `USER`; click
    `await screen.findByText('AAPL')` → `waitFor` `navigate` called with
    `{ name: 'researchDetail', isin: 'US0378331005' }` and `toHaveBeenCalledTimes(1)`.
  - `'click on the name button navigates once'`: click `button { name: 'Apple Inc.' }` → `toHaveBeenCalledTimes(1)`.
  - `'click on another cell of an unresearched row shows the note'`: click text `'MSFT'` → `'Not researched yet'`.
- [ ] **Step 2:** `npx vitest run src/pages/PortfolioPage.test.tsx` → first and third new test FAIL.
- [ ] **Step 3: Implement.** Guest row: `<tr className="row-link" onClick={() => openPosition(position.isin)}>`;
  remove the inner button's `onClick`. CSS: `.row-link { cursor: pointer; }`; change `tbody tr:hover` background
  from `#f9fafb` to `var(--accent-soft)`.
- [ ] **Step 4:** same command → PASS; then `npx vitest run` → all PASS.
- [ ] **Step 5: Commit** (user): `git add -- frontend/src && git commit -m "feat: whole portfolio row opens the research detail"`

### Task 3: Research row chevron and hover

**Files:**
- Modify: `frontend/src/pages/ResearchOverviewPage.tsx` (stock-row button, ~line 80), `frontend/src/styles.css`
  (`.stock-row` ~line 355 and its `@media (max-width: 800px)` block)
- Test: `frontend/src/pages/ResearchOverviewPage.test.tsx`

- [ ] **Step 1: Write the failing test** `'each row shows a chevron hidden from screen readers'`: after load,
  `const row = (await screen.findByText('SAP SE')).closest('button')!`;
  `const chevron = row.querySelector('.stock-row__chevron')`; expect `chevron` to have text `›` and
  `toHaveAttribute('aria-hidden', 'true')`.
- [ ] **Step 2:** `npx vitest run src/pages/ResearchOverviewPage.test.tsx` → FAIL.
- [ ] **Step 3: Implement.** Last child of the button:
  `<span className="stock-row__chevron" aria-hidden="true">›</span>`. CSS: grid gets a sixth column `auto`
  (desktop: `... auto auto`); chevron `color: var(--muted); font-size: 1.25rem; line-height: 1;`.
  `.stock-row:hover:not(:disabled), .stock-row:active:not(:disabled) { background: var(--accent-soft); }`.
  Mobile (`max-width: 800px`): grid `1fr auto auto` with name, ticker, chevron on the first line; badges stay on
  their own full-width line (`grid-column: 1 / -1`, keep `order` so the chevron stays on line one, e.g.
  `.stock-row__chevron { grid-row: 1; grid-column: 3; }`).
- [ ] **Step 4:** same command → PASS; `npx vitest run` → all PASS; `npm run build` → no TypeScript errors.
- [ ] **Step 5: Visual check** (user): `npm run dev`, look at start page, portfolio, research on desktop and in the
  browser's phone view.
- [ ] **Step 6: Commit** (user): `git add -- frontend/src && git commit -m "feat: chevron and visible hover on research rows"`

After all tasks: the user pushes; a new `v*` tag deploys the frontend.
