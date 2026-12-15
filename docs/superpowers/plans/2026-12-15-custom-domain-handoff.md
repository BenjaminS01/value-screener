# Handoff: own domain instead of the CloudFront address (2026-12-15)

For a new Claude session. This file replaces `2026-12-14-access-links-done-handoff.md` as entry point.
Live: `v3.5.0` (guest access links, tested by the user). Own domain: nothing decided, nothing built, no spec yet.

## Next step

Start with `superpowers:brainstorming`: show the user the open decisions below, one question at a time, most
important first. Then short design doc `docs/superpowers/specs/<date>-custom-domain-design.md`, plan, execution on
an own branch (e.g. `feature/custom-domain`). Every AWS change needs the user's explicit go; `terraform plan/apply`
run only in the user's ops environment (this WSL is the credential-free sandbox: `init -backend=false`, `fmt`,
`validate`, `test` only).

## Why

Invited guests receive an access link (`https://<host>/?access=<code>`). Today the host is the generated CloudFront
address (`<random>.cloudfront.net`), which looks random and can be mistaken for phishing; company mail filters may
also rate it lower. A domain with the operator's name matches the rest of what the guest receives and should make
the link more trustworthy. The user has **no domain yet**.

## Findings from the code (2026-12-15)

- `infra/app/cdn.tf`: one distribution, `viewer_certificate { cloudfront_default_certificate = true }`, no `aliases`,
  `PriceClass_100`. Output `cloudfront_domain` in `infra/app/outputs.tf`. Provider region `eu-central-1`
  (`infra/app/versions.tf`): an ACM certificate for CloudFront must be in `us-east-1` → second provider alias.
- Security headers policy sends HSTS with `include_subdomains = true` and one year max-age. On an own domain this
  binds **every subdomain** to HTTPS for a year: decide before go-live (apex vs. `www`/`app` subdomain).
- The backlog item "viewer TLS minimum" needs an own certificate: with the custom cert set
  `minimum_protocol_version = "TLSv1.2_2021"` and `ssl_support_method = "sni-only"` (no extra cost).
- App code needs no domain: session cookie without `Domain` attribute, `SameSite=Strict`, CSP `'self'`, frontend calls
  relative `/api/...`, the deploy workflow uses `CLOUDFRONT_DISTRIBUTION_ID`, not a URL.
- Access links are built from `location.origin` on the admin page: links created on the CloudFront address keep that
  host. After the switch, create new links while on the new domain. Old links keep working as long as the CloudFront
  address stays reachable.
- **Budget:** `infra/foundation/budget.tf` attaches a deny policy to the backend and deploy roles when the month
  exceeds 5 USD. Registering a domain through Route 53 (one-off fee, often 10-15 USD or more) would trip it and block
  the live app and deploys. Either register outside AWS, or raise/adjust the budget first (own decision).

## Open decisions (the user's)

1. **Where to register:** Route 53 (all in Terraform, but budget issue above) or an external registrar (domain fee
   outside AWS; DNS either at the registrar or delegated to a Route 53 hosted zone, about 0.50 USD/month).
2. **Name and ending:** e.g. `<firstname>-<lastname>.de` / `.dev` / `.com` (`.dev` forces HTTPS by itself).
3. **Apex or subdomain** for the app (`example.de` vs. `app.example.de` / `www`): affects DNS (apex needs ALIAS or
   CNAME flattening at external DNS) and the HSTS question above. Keep the apex free for something else later?
4. **Old CloudFront address:** keep reachable (old links work) or redirect to the new domain.
5. **Domain in the repo:** the domain contains the operator's name. Rule since 2026-12-13: operator personal data
   never goes into the repo. Proposal: Terraform variable from the gitignored `terraform.tfvars` (template in
   `terraform.tfvars.example` with a placeholder); README/docs keep a placeholder or no URL at all.
6. **Privacy policy / Impressum:** a new DNS provider outside AWS may need a sentence in the privacy policy (both
   languages). Check once the provider is chosen.

## Rough shape (for the design, not decided)

ACM certificate in `us-east-1` with DNS validation → CloudFront `aliases` + `viewer_certificate` (ACM, `sni-only`,
`TLSv1.2_2021`) → DNS records (Route 53 alias A/AAAA, or CNAME/ALIAS at the registrar) → live check (HTTPS, login,
access link on the new host) → README and docs updated. Small to medium project; mostly Terraform plus docs.

## Working mode (binding, unchanged)

Simple German, exactly one user step per message, Claude writes only inside the project directory, the user does
all git operations (push and PR on GitHub by themselves), no AWS change without an explicit go, secrets and personal
data never in chat output to services or in the repo. Public texts never name usernames, exact limits or internal
names. In the repo, commits and PRs never say who the guests are or name target countries/regions: use "guest" /
"visitor" / "Besucher". Every privacy policy change goes into both language versions. Brainstorming → short design
doc → plan → execution (subagent-driven; implementers do not commit, the user commits after each reviewed task).

## Deutsche Kurzfassung

Nächstes Projekt: eine eigene Domain statt der CloudFront-Adresse, damit Zugangslinks vertrauenswürdiger wirken. Du
hast noch keine Domain. Zuerst klären wir: wo registrieren (Achtung: Registrierung über AWS würde das 5-$-Budget
sprengen und die App sperren), welcher Name und welche Endung, Hauptdomain oder Subdomain, was mit der alten Adresse
passiert und dass dein Name nicht ins Repo kommt. Danach Design, Plan und Umsetzung, jede AWS-Änderung nur mit deinem Go.
