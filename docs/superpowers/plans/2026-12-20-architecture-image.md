# Architecture Image Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Draw `docs/images/architecture.svg` and use it instead of the Mermaid diagram under "Architecture".

**Architecture:** One hand-written SVG, one README edit.

**Tech Stack:** SVG 1.1, Markdown.

**Spec:** `docs/superpowers/specs/2026-12-20-architecture-image-design.md`

## Global Constraints

- No account ids, real domain, usernames, exact limits. No `;` in visible text.
- Solid background, system font stack, colours `#1f5c8c` (primary), greys, boundaries dashed.

## Review Focus

- The SVG is well-formed XML and renders (check by rendering to PNG and looking at it).
- No label overlaps a box or another label.
- Every arrow matches the real system (`docs/aws/aws-architecture-overview.md`).

---

### Task 1: Draw the SVG

- [ ] Write `docs/images/architecture.svg` per the spec.
- [ ] Check: `python3 -c "import xml.dom.minidom,sys; xml.dom.minidom.parse('docs/images/architecture.svg')"` exits 0.
- [ ] Render to PNG with any available renderer (no installs) and look at it. Expected: no overlaps, all text inside
  its box.

### Task 2: Use it in the README

- [ ] Replace the Mermaid block under `## Architecture` with
  `![Architecture: container view with trust boundaries](docs/images/architecture.svg)`. Keep the intro line.
- [ ] Check: `grep -c '```mermaid' README.md` → `1` (the research flow), link target exists, no `;` added.
- [ ] Hand the commit command to the user (no tag).
