# README Showcase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restructure `README.md` so it leads with what the project demonstrates, and move the developer how-to to
`docs/development.md`.

**Architecture:** Two Markdown files. `docs/development.md` takes the current `# Development` part (README lines
239–396) almost verbatim; `README.md` is rewritten in the order fixed by the spec.

**Tech Stack:** GitHub-flavoured Markdown, Mermaid.

**Spec:** `docs/superpowers/specs/2026-12-20-readme-showcase-design.md`

## Global Constraints

- English, factual tone, no marketing words ("cutting-edge", "world-class", ...).
- README stays anonymous: "the operator"; no name, contact or profile links.
- Never "recruit*", never countries or regions, never usernames, exact limits, counts of accounts or internal names.
- Real domain never appears; use `value-screener.<domain>`.
- Every claim must be backed by the repo. CI (`.github/workflows/ci.yml`) runs backend, frontend and deep-analysis
  tests; do not claim Terraform runs in CI. Never invent numbers (no coverage %).
- Keep all existing image paths in `docs/images/`; no new images.
- No change outside `README.md` and `docs/development.md`. No `v*` tag.
- Later, not in this plan (user decision 2026-12-20): run the Terraform tests (mock provider, no credentials) in CI,
  then mention it in the README.

## Review Focus

- A reader who only reads the first screen sees the pitch, "At a glance" and the start of "What this project
  demonstrates" (check: these end before ~line 45 of the README).
- Every relative link in both files resolves to an existing path (check in Task 3).
- Mermaid blocks still render on GitHub (unchanged syntax, fenced as `mermaid`).
- Nothing from the old developer part is lost (check in Task 1 by diff).
- Neutral-wording grep finds nothing (Task 3).

---

### Task 1: Move the developer part to `docs/development.md`

**Files:**
- Create: `docs/development.md`

- [ ] **Step 1:** Create `docs/development.md` with heading `# Development` and a one-line intro ("How to run, test,
  research and deploy Value Screener locally. Overview: [README](../README.md)."). Copy README lines 241–396
  (`## Prerequisites` to the end of `## Build and deploy`) unchanged, except: in the deploy example replace
  `v3.3.0` with `vX.Y.Z` (both places in that line). Fix relative paths that change with the new folder: none of the
  copied text links to repo files today; re-check after copying.
- [ ] **Step 2: Verify nothing was lost**

Run: `diff <(sed -n '241,396p' README.md) <(sed -n '4,$p' docs/development.md)` (adjust start line to the copied
block). Expected: only the `vX.Y.Z` line differs.

### Task 2: Rewrite `README.md`

**Files:**
- Modify: `README.md` (full rewrite, in this order)

- [ ] **Step 1: Header.** Title, CI badge (unchanged), pitch in two sentences: a research tool for value investing,
  built to show production-grade engineering with Java, AWS serverless, Terraform and AI-assisted research; it
  describes, people decide. Then `**At a glance**` as 5–6 short bullets: live on its own domain behind login (guest
  links on request); Java 21 / Spring Boot 3 on Lambda with SnapStart, React + TypeScript; AWS serverless, 100 %
  Terraform in four stacks; deploy only via version tag with OIDC, no stored keys; AI research with
  prompt-injection safeguards and human review; near-zero idle cost. Login screenshot after it.
- [ ] **Step 2: `## What this project demonstrates`.** Six bullets, bold lead + one sentence + evidence link:
  1. Architecture with explicit trade-offs → `#architecture-decisions`, `docs/aws/aws-architecture-overview.md`
  2. Security by design (session/CSRF, brute-force protection, least privilege by default, edge hardening, hashed
     secrets) → `#security`, `backend/src/main/java/com/valuescreener/security/`
  3. Infrastructure as code and cost control (four stacks, data separate from app, budget with automatic deny
     action) → `infra/`, `infra/foundation/budget.tf`
  4. Quality: test-driven, tests on every push → `.github/workflows/ci.yml`
  5. Traceable process: every feature starts as a written design and a step-by-step plan, then TDD and review →
     `docs/superpowers/specs/`, `docs/superpowers/plans/`, `PROJECT-STATUS.md`
  6. AI-assisted engineering under human control: AI as a tool in development and research, with sandboxing,
     least-privilege tokens and human review; lessons written down → `#how-research-data-gets-in`,
     `docs/learning/`
- [ ] **Step 3: `## Architecture`.** Intro line, existing Mermaid diagram unchanged. Then `### Architecture decisions`
  as a table `Decision | Alternative considered | Why`, built from the current "Why this shape" bullets (serverless
  without VPC/NAT vs. containers/VM; one CloudFront origin vs. separate API domain with CORS; data stack separate
  from app stack vs. one stack; SnapStart vs. provisioned concurrency; deploy via tag and alias switch vs. manual
  deploy; single DynamoDB table vs. relational DB; local sandboxed research vs. research in AWS). Only alternatives
  that the existing docs or specs support; otherwise phrase as the obvious default. Keep the own-domain sentence and
  runbook link. Then the Terraform stack table and the tech stack table unchanged.
- [ ] **Step 4: `## Security`.** Shorten the six bullets to the essentials, then add `### Security decisions` as a
  table `Decision | Why` (deliberate trade-offs, one line each):
  1. CI deploys code only and cannot change infrastructure; Terraform is applied by a human from a separate
     environment (spec `2026-11-14-serverless-terraform-design.md`, decision 6) → least privilege for the pipeline,
     a compromised workflow cannot open the infrastructure.
  2. OIDC with short-lived credentials instead of stored access keys.
  3. AI research runs locally in a sandbox, not in AWS; the ingest endpoint does not exist in AWS.
  4. Separate ingest and sync tokens, each allows exactly one action.
  5. Protection in the application (rate limit, lockout, uniform answers) instead of a paid WAF: a cost/protection
     trade-off for a small, login-only app.
  6. API reachable only through CloudFront (origin secret header).
  7. Only hashes stored (bcrypt, SHA-256), never plain secrets; none in repo, state or command line.
- [ ] **Step 5: `## The product`.** One paragraph + compact bullets: research with 18 fixed criteria (key figures
  and qualitative findings), every value with source and date, stale marker, history; investment thesis; the
  operator's portfolio as example (other users see only which stocks); sector groups; deep-analysis placeholder
  Lambda; roles ADMIN/USER with the existing table, USER column header "USER (personal accounts and guest links)";
  guest access links; "Deliberately not included". Keep screenshots research-overview, research-detail,
  research-figures, portfolio. Then `### How research data gets in`: merge the two intro paragraphs into one, keep
  the Mermaid flow and the two "why" bullets.
- [ ] **Step 6: `## Built and roadmap`.** Existing table plus row `Own domain with TLS certificate (ACM), DNS in
  Terraform | ✅ live` after the serverless row. Keep roadmap screenshot and links. Then `## Learning notes` (existing
  text).
- [ ] **Step 7: `## Development`.** Three lines: prerequisites in one sentence, `./dev-up.sh` quick start, link to
  `docs/development.md` for tests, accounts, research sandbox and deploy. Then `## Disclaimer` unchanged.

### Task 3: Verify

- [ ] **Step 1: Links.** Run a small script over both files that extracts relative Markdown links and image paths
  and checks each with `test -e` (anchors: check the heading exists). Expected: no missing target.
- [ ] **Step 2: Wording.** Run `grep -inE 'recruit|v3\.[0-9]' README.md docs/development.md`. Expected: no hit.
  Then read both files once against the Global Constraints (no names, regions, limits, internal names).
- [ ] **Step 3: Length.** `wc -l README.md`. Expected: clearly below 300 lines; first screen check from Review Focus.
- [ ] **Step 4: Hand over to the user** with the commit commands (user runs git, directly on `main`, no tag):

```bash
git add -- README.md docs/development.md docs/superpowers/specs/2026-12-20-readme-showcase-design.md docs/superpowers/plans/2026-12-20-readme-showcase.md docs/superpowers/plans/2026-12-20-readme-review-handoff.md
git commit -m "docs: README as engineering showcase, developer guide moved"
```
