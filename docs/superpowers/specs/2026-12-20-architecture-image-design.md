# Architecture image for the README (design, 2026-12-20)

## Intent

A drawn architecture image that looks professional at first sight and shows architect-level thinking. It replaces
the Mermaid diagram under "Architecture" in the README. The research Mermaid diagram further down stays.

## Decisions (agreed with the user)

- C4 container view as a hand-written SVG: `docs/images/architecture.svg`, about 1200 × 750, solid light background
  (readable in GitHub dark mode), app colours (blue `#1f5c8c`, greys), no AWS icon package.
- Trust boundaries as dashed frames: AWS (eu-central-1), GitHub Actions, ops environment (human, MFA), dev machine
  without cloud credentials (AI research skill in the Docker sandbox, local backend).
- Arrows: runtime path solid (browser → CloudFront → S3 / API Gateway → backend Lambda → DynamoDB, SSM,
  deep-analysis Lambda), deploy and operations dashed (CI deploys code via OIDC without infrastructure rights,
  Terraform applied from the ops environment, push script with sync token).
- Small legend. No account ids, no real domain, no exact limits, no `;` in labels.

## Approaches

1. Hand-written SVG (chosen): sharp, diffable, no tools to install.
2. Drawing tool (draw.io, Excalidraw) and exported PNG: nicer editing, but a tool to install and a binary in git.
3. Official AWS icons: instantly recognisable, but needs the icon package and fits C4 less well.

## Left to the builder

Exact coordinates, wording of the short labels, line routing.
