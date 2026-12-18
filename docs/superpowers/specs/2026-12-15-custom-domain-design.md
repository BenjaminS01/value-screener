# Design: own domain for the app (2026-12-15)

Short design. Decisions from the brainstorming with the user on 2026-12-15.

## Intent

Guests receive an access link (`https://<host>/?access=<code>`). Today the host is the generated CloudFront address,
which looks random and can be taken for phishing. A `.com` domain with the operator's name should make visitors
worldwide as likely as possible to click. Priorities: security, legal safety, then price.

## Decided (by the user)

- **Registration** at an external (German) registrar, not Route 53: domain fee outside AWS, so the 5 USD budget
  deny policy (`infra/foundation/budget.tf`) is not tripped. Exact registrar and name chosen at purchase time.
- **Ending `.com`** (most familiar to non-technical readers; `.dev` considered, not chosen).
- **Subdomain per project:** the app runs on `value-screener.<domain>.com`. The apex `<domain>.com` stays free for a
  later personal site (separate project). Reason: browser isolation between projects (cookies, storage) and no
  base-path change in the app.
- **DNS zone in Route 53, created in `infra/foundation`** (lives as long as the account setup; name servers are
  entered at the registrar only once). Later projects and the personal site reuse the same zone.
- **Old CloudFront address** stays reachable unchanged (no links sent yet; no redirect).

## Approaches considered (zone placement)

1. Zone in `foundation`, certificate and records in `app`. **Chosen**: zone survives app rebuilds, everything in Terraform.
2. Everything in `app`: rebuilding the app would create new name servers and take the domain offline until the
   registrar entry is changed by hand.
3. Zone created by hand in the console, Terraform reads it: independent of the project, but an undocumented manual step.

## Design (my calls, open to correction)

- **Domain never in the repo:** variable `domain_name` (e.g. `example.com`) in both stacks' gitignored
  `terraform.tfvars`; `.example` files get a placeholder. README/docs keep a placeholder or no URL.
- **foundation:** `aws_route53_zone` for the apex; output `name_servers` (for the registrar). A CAA record on the apex
  allowing only `amazon.com` to issue certificates.
- **app:** finds the zone by name (data source, like the other cross-stack lookups in `lookups.tf`). Second provider
  alias `us-east-1` for an ACM certificate for `value-screener.<domain>` only (no wildcard), DNS validation records
  in the zone, `aws_acm_certificate_validation`. Distribution gets `aliases`, `viewer_certificate` with the ACM cert,
  `ssl_support_method = "sni-only"`, `minimum_protocol_version = "TLSv1.2_2021"` (closes the backlog item "viewer
  TLS minimum"). Alias A and AAAA records to the distribution. New output with the app URL.
- **HSTS** stays as is (`include_subdomains = true`): on `value-screener.<domain>` it covers only its own subdomains,
  not the apex.
- **Cost:** hosted zone about 0.50 USD/month plus negligible queries; public ACM certificates are free.
- **Tests:** extend the mock-provider tests (`infra/*/tests`) for zone, CAA, certificate, aliases, TLS minimum.
- **Privacy policy:** the registrar receives no visitor data and DNS stays at AWS: expected no change; re-check
  during implementation (both languages if anything changes).

## Rollout order (user-run, one step at a time)

1. User buys the domain (registrar account with 2FA, auto-renew on, transfer lock on: an expired domain could be
   taken over by someone else and the links would point to them).
2. `terraform apply` in foundation → zone; user enters the four name servers at the registrar; wait until they resolve.
3. `terraform apply` in app → certificate validates, aliases and records go live.
4. Live check: HTTPS on the new host, TLS minimum, login, create an access link on the new host and open it.
5. README and docs updated (placeholder, no real domain).

## Non-goals

- Personal site on the apex, further projects (later, own projects).
- Redirecting or disabling the CloudFront address.
- DNSSEC (needs a KMS key, about 1 USD/month, and registrar support; possible later).
- HSTS preload list.

## Left to the builder

Resource names, file split inside each stack, exact test cases, wording of README/doc updates.
