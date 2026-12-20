# Value Screener

[![CI](https://github.com/BenjaminS01/value-screener/actions/workflows/ci.yml/badge.svg)](https://github.com/BenjaminS01/value-screener/actions/workflows/ci.yml)

**A research tool for value investing, built to show production-grade engineering with Java, AWS serverless,
Terraform and AI-assisted research.** For each company it shows checked key figures and assessments with source and
date. It **does not trade and does not recommend**: it describes, people decide.

**At a glance**

- **Live** on its own domain, login only. Visitors get a personal guest link from the operator.
- **Java 21 / Spring Boot 3** as an AWS Lambda with SnapStart, **React + TypeScript** frontend.
- **AWS serverless, built entirely with Terraform** in four stacks, with near-zero cost while idle.
- **Deploys only via version tag** through GitHub Actions with OIDC, no stored keys.
- **AI research with prompt-injection safeguards**: sandboxed, least-privilege tokens, a human reviews every result.

![Login page with project overview](docs/images/login.png)

---

## What this project demonstrates

- **Architecture with explicit trade-offs.** Every major choice is written down with its alternative, from
  replacing a first ECS/RDS setup with serverless to keeping data in its own stack. See
  [Architecture decisions](#architecture-decisions) and the
  [architecture overview](docs/aws/aws-architecture-overview.md).
- **Security by design.** Session and CSRF protection, brute-force defence, closed-by-default endpoints, a pipeline
  that cannot change infrastructure, and no plain secrets anywhere. See [Security](#security) and
  [`security/`](backend/src/main/java/com/valuescreener/security/).
- **Infrastructure as code and cost control.** Four Terraform stacks, data separated from the app, and a monthly
  budget with an automatic deny action as the safety net. See [`infra/`](infra/) and
  [`budget.tf`](infra/foundation/budget.tf).
- **Quality.** Test-driven development. Backend, frontend and Lambda tests run on every push, and so do the
  Terraform tests, with mock providers and no cloud credentials. See [`ci.yml`](.github/workflows/ci.yml) and
  [`infra/app/tests/`](infra/app/tests/).
- **A traceable process.** Every feature starts as a written design and a step-by-step plan, then test-first
  implementation and review. See [`specs/`](docs/superpowers/specs/), [`plans/`](docs/superpowers/plans/) and
  [`PROJECT-STATUS.md`](PROJECT-STATUS.md).
- **AI-assisted engineering under human control.** AI is used as a tool in development and research, with
  sandboxing, narrow tokens and human review, and the lessons are written down. See
  [How research data gets in](#how-research-data-gets-in) and the [learning notes](docs/learning/).

---

## Architecture

Serverless on AWS (`eu-central-1`), built entirely with Terraform:

```mermaid
flowchart TB
    U["Browser"] -->|HTTPS| CF["CloudFront<br/>security headers, strict CSP"]
    CF -->|"static files"| S3["S3<br/>React app"]
    CF -->|"/api/*"| GW["API Gateway<br/>HTTP API, throttled"]
    GW --> BE["Lambda: backend<br/>Spring Boot, Java 21, SnapStart"]
    BE --> DB[("DynamoDB<br/>one table")]
    BE --> SSM["SSM Parameter Store<br/>password hashes, secrets"]
    BE -->|"AWS SDK"| DA["Lambda: deep-analysis demo<br/>Quarkus"]
    GH["GitHub Actions"] -.->|"tag v*: test, build, deploy<br/>(OIDC, no stored keys)"| BE
    GH -.-> DA
    GH -.-> S3
```

### Architecture decisions

| Decision | Alternative | Why |
|---|---|---|
| Lambda, DynamoDB, S3 + CloudFront | The first version ran on ECS with RDS in a VPC | Almost nothing to pay while idle: no servers, no VPC, no NAT gateway. The app scales to zero by itself. |
| One CloudFront origin for frontend and `/api/*` | Separate API domain with CORS | No CORS, one place for security headers, and the API is reachable only through CloudFront. |
| Data in its own Terraform stack | One stack for everything | Tearing down or rebuilding the app stack deletes no data, and the table is protected against deletion. |
| Lambda SnapStart for Spring Boot | Provisioned concurrency, or a lighter framework | Short cold starts at no extra cost, while keeping Spring Boot. |
| Deploy only via version tag and a `live` alias | Deploys by hand | Every deploy runs all tests and is reproducible. If a step fails, `live` stays on the old version. |
| Terraform owns configuration, CI owns code | CI also runs Terraform | Clear ownership: infrastructure changes are deliberate and made by a human, code ships often. The security side is under [Security decisions](#security-decisions). |
| Deep analysis is a placeholder for now. An AI skill (Claude Code) researches locally and results are pushed live after review | Deep analysis fetches research data itself via an AI API | Test runs via the API were expensive, partly because of the safeguards the results need (bounded web search, citation checks). Running the AI research locally keeps the app's running costs near zero while it is small. The review-and-push step would not scale to a large app, so the in-app deep analysis stays the target (see roadmap and [AI cost control](docs/learning/10-real-world-ai-cost-control.md)). |
| Own domain with ACM certificate, DNS zone in Terraform | CloudFront default address | Stable address, TLS 1.2 or higher. Setup in the [runbook](docs/aws/custom-domain-runbook.md). |

| Terraform stack | Holds |
|---|---|
| `infra/bootstrap` | state bucket |
| `infra/foundation` | artifact bucket, GitHub OIDC, deploy role, budget with deny action, DNS zone for `<domain>` |
| `infra/data` | DynamoDB table (protected against deletion), SSM secrets |
| `infra/app` | both Lambdas, HTTP API, frontend bucket, CloudFront, ACM certificate and DNS records for `value-screener.<domain>` |

### Tech stack

| Area | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3, Spring Security, Spring Session, AWS SDK v2 (DynamoDB enhanced client) |
| Deep-analysis Lambda | Java 21, Quarkus |
| Frontend | React 18, TypeScript, Vite, Vitest + Testing Library |
| Infrastructure | Terraform, AWS Lambda, API Gateway, DynamoDB, S3, CloudFront, SSM, IAM/OIDC, Budgets |
| CI/CD | GitHub Actions (application and Terraform tests on every push, deploy on version tag) |
| Research | Claude Code skill in a Docker sandbox |

---

## Security

The login page is public, so the app protects itself without paid services:

- **Session login** with an `HttpOnly`, `Secure`, `SameSite=Strict` cookie, a new session id after login, and CSRF
  protection for every changing request. Sessions live in DynamoDB, so they work across Lambda instances.
- **Brute-force protection:** rate limit per IP with growing delays and a temporary account lock. The answer is the
  same whether a user exists, is locked or typed a wrong password, in text and in timing.
- **Guest links** carry a long random code, grant at most the read-only USER role and give the same answer whether
  unknown, expired or revoked.
- **Closed by default:** write endpoints require the ADMIN role unless explicitly opened. USER views structurally do
  not contain private fields.
- **Edge hardening:** HSTS, a strict Content Security Policy, no framing.

### Security decisions

| Decision | Why |
|---|---|
| CI deploys code only and cannot change infrastructure. Terraform is applied by a human from a separate environment | Least privilege for the pipeline: the deploy role can only update the two Lambdas and the frontend, so a compromised workflow cannot change permissions, data or the network. |
| AI coding agents work in an environment without any cloud credentials. AWS access exists only in a separate ops environment, with MFA and short-lived sessions | An agent reads files and runs commands, so anything it can reach could end up in its context. It cannot leak what it never has. |
| OIDC with short-lived credentials instead of stored access keys | No long-lived secret that could leak from CI. |
| AI research is isolated: a sandbox with a read-only repository and a token that can only write locally, and a human reviews every result | Web content is untrusted (prompt injection): a manipulated session can do almost nothing. |
| Separate ingest and sync tokens, each allowed exactly one action | A leaked token can do very little, and only in one place. |
| Protection in the application instead of a paid WAF | A deliberate cost/protection trade-off for a small, login-only app. |
| API reachable only through CloudFront (origin secret header) | Edge protections cannot be bypassed by calling the API directly. |
| Only bcrypt and SHA-256 hashes stored, no secrets in repo, Terraform state or on the command line | Nothing usable leaks from the code, the state or the shell history. |

---

## The product

**Research overview**, grouped by sector group or by country:

![Research overview grouped by sector](docs/images/research-overview.png)

**Company detail** with overview, investment thesis and key figures:

![Company detail with overview and investment thesis](docs/images/research-detail.png)

**Every figure and assessment** with its as-of date, a "Stale" badge when it is old, and a source link:

![Key figures and qualitative findings, each with source and date](docs/images/research-figures.png)

- **Research with 18 fixed criteria**, always in the same order so companies are comparable: key figures (P/E, P/B,
  return on equity, margins, free cash flow, debt, insider ownership, ...) and qualitative findings (moat,
  management, profit stability, value trap assessment, ...). Every value has a source link and an as-of date,
  missing ones show as "Not researched". Old values are marked "Stale", and a new research run never overwrites
  history.
- **Investment thesis** per stock: why it is interesting, expected development, exit criteria, status. "Holding" is
  derived from the portfolio, so it can never contradict the real holdings. Marked as personal view, not advice.
- **Portfolio:** the operator's personal portfolio, shown as an example. Other users only see *which* stocks are
  held: quantities, prices and dates are never sent to their browser.
- **Sector groups:** suggested by the AI during research, changeable by the operator, and a group set by hand is never
  overwritten.
- **Deep analysis (placeholder):** a button that calls a separate Lambda and proves the wiring (backend → AWS SDK →
  Lambda, with daily limits). Later this becomes the in-app research.
- **Guest access links:** the operator creates a personal link per visitor. It signs in with the read-only USER
  view, expires after a set time and can be revoked on its own.
- **Deliberately not included:** no trading, no broker connection, no recommendations, no automatic market
  screening, no public view, no self-registration.

![Portfolio as seen by the ADMIN, with a sample position](docs/images/portfolio.png)

| | ADMIN (operator) | USER (personal accounts and guest links) |
|---|---|---|
| See which stocks are held | ✅ with quantity, price, date | ✅ company, ticker, group only |
| Edit the portfolio | ✅ | ❌ |
| Read research, history and thesis | ✅ | ✅ |
| Change groups, edit the thesis | ✅ | ❌ |
| Deep-analysis button | ✅ | ✅ with own daily limit |

Every permission is enforced in the backend. A hidden button in the frontend is only a hint, never the protection.

### How research data gets in

**Interim solution, chosen to save costs:** the in-app deep analysis is meant to gather research data via an AI API,
but test runs were expensive, partly because of the necessary safeguards. Until that is solved, the same AI research
runs **locally**, never in AWS, and the app pays nothing for AI API calls. The review-and-push step would not scale to
a large app.

An AI assistant (a Claude Code skill) searches the web inside an isolated Docker sandbox and fills the 18 criteria
with sources. The operator reviews the result, and only then a script on the operator's machine pushes the reviewed
snapshot to the live system.

```mermaid
flowchart LR
    A["AI research skill<br/>(Claude Code in a Docker sandbox)"] -->|"ingest token,<br/>local only"| B["Local backend"]
    B --> C{"Operator reviews<br/>and assigns a group"}
    C -->|"push script,<br/>separate sync token"| D["Live backend on AWS"]
```

- **Web content is untrusted.** A web page can contain text that looks like an instruction to the model (indirect
  prompt injection). So the skill runs in a sandbox that mounts only this repository read-only and gets a token
  that can do exactly one thing: write a snapshot to the *local* backend.
- **A human checks every result** before it goes live.

---

## Built and roadmap

| Part | Status |
|---|---|
| Login with roles, brute-force protection | ✅ live |
| Personal guest access links | ✅ live |
| Portfolio (role-dependent) | ✅ live |
| Research with 18 criteria, data age, history, groups | ✅ live |
| Investment thesis | ✅ live |
| Deep-analysis placeholder via Lambda, daily limits | ✅ live |
| Serverless AWS with Terraform, deploy via tag, research sync | ✅ live |
| Own domain with TLS certificate, DNS in Terraform | ✅ live |
| Quarterly reports (PDF upload) and AI chat with page citations | ⏳ planned, design done |
| AI evaluation of quarterly reports against the thesis | ⏳ planned |
| Deep analysis in the app (replaces the local research skill) | ⏳ later |

The detail page already reserves the places for these features:

![Placeholders for quarterly reports, AI chat and deep analysis](docs/images/research-roadmap.png)

## Learning notes

The project is also a learning project. [`docs/learning/`](docs/learning/) holds short write-ups of real bugs and
decisions from this codebase, e.g. prompt injection, verifying API claims with `javap`, cross-checking LLM
citations, config precedence gotchas and AI cost control.

---

## Development

Java 21, Maven, Node 20 and Docker. Quick start:

```bash
cp .env.example .env      # then fill in the hashes, see the developer guide
./dev-up.sh               # DynamoDB Local, backend (profile local) and frontend
```

Tests, accounts, the research sandbox, pushing research live and deploying: see
[`docs/development.md`](docs/development.md).

---

## Disclaimer

This is a technical demo project. All content is automatically generated analysis based on publicly available data
and is not investment advice or a recommendation.
