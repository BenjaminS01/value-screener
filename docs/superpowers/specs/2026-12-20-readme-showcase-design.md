# README as an engineering showcase (design, 2026-12-20)

## Intent

The README is the first thing showcase visitors read. Within a short read it should show senior-level engineering:
architecture with trade-offs, security by design, cost control, quality, a traceable process. Product details
(criteria list, roles, groups) are secondary and move down or get shorter.

## Goals

- Lead with what the project demonstrates, each point backed by a link to evidence in the repo.
- Make architecture decisions visible as decision / alternative / why.
- Show the AI-assisted way of working openly as a strength (spec → plan → tests → review, human in control).
- Keep the README short enough to scan; move the developer how-to out.

## Non-goals and anti-goals

- No author section: the README stays anonymous ("the operator"). No name, links or contact data.
- Never the word "recruiter", never target countries or regions; never usernames, exact limits, counts or internal
  names. The real domain stays `<domain>`.
- No new claims that the code does not back up. No marketing tone.
- No code, infrastructure or deploy change; README-only work needs no `v*` tag.

## Approaches

1. **Restructure the README, move the developer part to `docs/development.md` (chosen).** Showcase content leads,
   the how-to stays complete in one linked file.
2. Only reorder sections inside the README: less work, but the developer half keeps the README long.
3. Short README plus several new docs (architecture decisions, process): more files to maintain, the reader has to
   click more.

## Structure (as agreed)

1. Title, CI badge, two-sentence pitch, "At a glance" (live on own domain, Java 21 / Spring Boot, AWS serverless,
   Terraform, CI/CD via tag, AI research with prompt-injection safeguards).
2. "What this project demonstrates": about six points with evidence links (architecture and trade-offs, security by
   design, cost control, quality with TDD and CI, traceable process with specs and plans, AI-assisted development under
   human control, learning notes).
3. Architecture: Mermaid diagram, compact table "decision / alternative / why", Terraform stacks, tech stack.
4. Security: kept, slightly tighter.
5. Product: compact feature overview with the existing screenshots, research data flow.
6. Built and roadmap (adds own domain), learning notes.
7. Development: a short pointer to `docs/development.md`, which takes the current developer part unchanged except
   for fixes.
8. Disclaimer.

Small fixes on the way: deploy example uses `vX.Y.Z` instead of `v3.3.0`; the roles table names no account counts.

## Left to the builder

Exact wording, which evidence files to link, order inside sections. New screenshots are taken later by the user.
