# Custom Domain Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The app is served at `https://value-screener.<domain>` with an own ACM certificate; the DNS zone for
`<domain>` lives in Route 53 and is managed by Terraform.

**Architecture:** `infra/foundation` creates the hosted zone for the apex (long-lived, name servers entered once at
the registrar) plus a CAA record. `infra/app` finds the zone by name, issues a DNS-validated ACM certificate in
`us-east-1` (second provider alias) for `value-screener.<domain>` only, attaches it to the existing CloudFront
distribution with `sni-only` / `TLSv1.2_2021`, and adds alias A/AAAA records. The CloudFront address stays reachable.

**Tech Stack:** Terraform `>= 1.15`, AWS provider `~> 6.23`, `terraform test` with mock providers.

**Spec:** `docs/superpowers/specs/2026-12-15-custom-domain-design.md`

## Global Constraints

- The real domain never appears in the repo: only in the gitignored `terraform.tfvars`. Tests and docs use
  `example.com` / `<domain>`.
- Variable `domain_name` = apex, lowercase, no trailing dot, no `www.` (e.g. `example.com`), same in both stacks.
- App host is fixed: `value-screener.${var.domain_name}`. Certificate for exactly that name, no wildcard, no SANs.
- CAA on the apex: `0 issue "amazon.com"` and `0 issuewild ";"`.
- Viewer certificate: `ssl_support_method = "sni-only"`, `minimum_protocol_version = "TLSv1.2_2021"`.
- Security headers policy (HSTS etc.) unchanged. App code and deploy workflow unchanged; no new tag needed.
- In this WSL only `terraform init -backend=false`, `fmt`, `validate`, `test`. Never `plan`/`apply`, no AWS CLI.
- Implementers do not commit; the user commits after each reviewed task. Repo texts: neutral wording ("guest",
  "visitor"), no personal data, no usernames or exact limits in public texts.

## Review Focus

1. A domain typed as `Example.com`, `example.com.` or `www.example.com` → rejected by variable validation (Task 1, Task 2 tests).
2. Accidental destroy of the zone (would change the name servers) → `prevent_destroy` on the zone (Task 1).
3. CloudFront must not get the certificate before it is validated → `viewer_certificate` uses
   `aws_acm_certificate_validation.app.certificate_arn` (Task 2 test).
4. The old `*.cloudfront.net` address keeps working → output `cloudfront_domain` stays; live check in rollout.
5. Real domain leaking into a commit → `git grep` check in Task 3 before handing over.

---

### Task 1: Hosted zone and CAA in foundation

**Files:**
- Create: `infra/foundation/dns.tf`
- Modify: `infra/foundation/variables.tf`, `infra/foundation/outputs.tf`, `infra/foundation/terraform.tfvars.example`
- Modify (add `domain_name = "example.com"` to `variables {}`): `infra/foundation/tests/artifacts.tftest.hcl`,
  `budget.tftest.hcl`, `iam.tftest.hcl`
- Test: `infra/foundation/tests/dns.tftest.hcl`

**Interfaces:**
- Produces: `variable "domain_name"` (string, validated); `aws_route53_zone.main` (name `var.domain_name`);
  output `name_servers` (list of strings). App (Task 2) finds the zone by name, not via state.

- [ ] **Step 1: Write `tests/dns.tftest.hcl`** (mock provider like `budget.tftest.hcl`, `variables { alert_email = "alerts@example.com", domain_name = "example.com" }`)

```hcl
run "zone_and_caa_for_the_apex" {
  command = plan
  assert {
    condition     = aws_route53_zone.main.name == "example.com"
    error_message = "Zone must be for the apex domain."
  }
  assert {
    condition = (
      aws_route53_record.caa.name == "example.com" && aws_route53_record.caa.type == "CAA"
      && toset(aws_route53_record.caa.records) == toset(["0 issue \"amazon.com\"", "0 issuewild \";\""])
    )
    error_message = "CAA: only Amazon may issue, no wildcard certificates."
  }
}

run "rejects_badly_typed_domains" {
  command         = plan
  variables { domain_name = "www.Example.com." }
  expect_failures = [var.domain_name]
}
```

Add two more `expect_failures` runs for `"www.example.com"` and `"example"` (no dot).

- [ ] **Step 2: Run, expect FAIL** — `cd infra/foundation && terraform init -backend=false && terraform test` (unknown variable / resource).

- [ ] **Step 3: Implement**
  - `variables.tf`: `domain_name`, description "Apex domain (e.g. example.com). Set in terraform.tfvars (gitignored),
    never in the repo." Validation: regex `^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$`
    AND `!startswith(var.domain_name, "www.")`.
  - `dns.tf`: `aws_route53_zone.main` with `lifecycle { prevent_destroy = true }` and a comment why (new zone = new
    name servers = domain offline until changed at the registrar); `aws_route53_record.caa` on the apex, TTL 3600.
  - `outputs.tf`: `name_servers` ("Enter these four at the registrar.").
  - `terraform.tfvars.example`: `domain_name = "example.com"`.
  - Existing three test files: add `domain_name = "example.com"` to their `variables {}`.

- [ ] **Step 4: Run, expect PASS** — `terraform fmt -check -recursive && terraform validate && terraform test` (all foundation tests green).

- [ ] **Step 5: Hand over for review; user commits.**

### Task 2: Certificate, CloudFront alias and records in app

**Files:**
- Create: `infra/app/domain.tf`
- Modify: `infra/app/versions.tf`, `infra/app/variables.tf`, `infra/app/cdn.tf`, `infra/app/outputs.tf`,
  `infra/app/terraform.tfvars.example`
- Modify (add `domain_name = "example.com"` to `variables {}` and a second `mock_provider "aws" { alias = "us_east_1" }`):
  all five `infra/app/tests/*.tftest.hcl`
- Test: `infra/app/tests/domain.tftest.hcl`

**Interfaces:**
- Consumes: the zone from Task 1 by name (`data "aws_route53_zone" "main" { name = var.domain_name }`).
- Produces: `local.app_domain = "value-screener.${var.domain_name}"`; provider `aws.us_east_1`;
  `aws_acm_certificate.app`, `aws_route53_record.cert_validation`, `aws_acm_certificate_validation.app`,
  `aws_route53_record.app` (for_each `toset(["A", "AAAA"])`); output `app_url`.

- [ ] **Step 1: Write `tests/domain.tftest.hcl`**: copy the mocks of `cdn.tftest.hcl`; add `mock_data "aws_route53_zone"`
  (`zone_id = "Z0123456789EXAMPLE"`, `name = "example.com"`), `aws_cloudfront_distribution` defaults
  `domain_name = "d111111abcdef8.cloudfront.net"`, `hosted_zone_id = "Z2FDTNDATAQYW2"`, and a
  `mock_provider "aws" { alias = "us_east_1", override_during = plan }` mocking `aws_acm_certificate`
  (`domain_validation_options` with one entry for `value-screener.example.com`) and `aws_acm_certificate_validation`
  (`certificate_arn = "arn:aws:acm:us-east-1:123456789012:certificate/test"`). Runs (all `command = plan`):
  - `certificate_only_for_the_app_host`: `aws_acm_certificate.app.domain_name == "value-screener.example.com"`,
    `validation_method == "DNS"`, `length(subject_alternative_names) == 0` (or null/empty).
  - `validation_record_in_the_zone`: `aws_route53_record.cert_validation.zone_id == "Z0123456789EXAMPLE"`, type CNAME,
    name/records from the mocked validation option.
  - `cloudfront_uses_the_validated_certificate`: `aliases == toset(["value-screener.example.com"])`,
    `viewer_certificate[0].acm_certificate_arn == "arn:aws:acm:us-east-1:123456789012:certificate/test"`,
    `ssl_support_method == "sni-only"`, `minimum_protocol_version == "TLSv1.2_2021"`,
    `cloudfront_default_certificate == false`.
  - `alias_records_a_and_aaaa`: keys `toset(["A", "AAAA"])`, each `name == "value-screener.example.com"`,
    alias name `d111111abcdef8.cloudfront.net`, alias zone `Z2FDTNDATAQYW2`, `evaluate_target_health == false`.
  - `app_url_output`: `output.app_url == "https://value-screener.example.com"`.
  - `rejects_badly_typed_domains`: `expect_failures = [var.domain_name]` for `www.example.com`.

- [ ] **Step 2: Run, expect FAIL** — `cd infra/app && terraform init -backend=false && terraform test`.

- [ ] **Step 3: Implement**
  - `versions.tf`: second `provider "aws"` with `alias = "us_east_1"`, `region = "us-east-1"`, same `default_tags`;
    comment: CloudFront only accepts ACM certificates from us-east-1.
  - `variables.tf`: `domain_name`, same description and validation as foundation.
  - `domain.tf`: data source for the zone; `local.app_domain`; certificate (`provider = aws.us_east_1`,
    `lifecycle { create_before_destroy = true }`); **one** validation record without `for_each`, built from
    `one(aws_acm_certificate.app.domain_validation_options)` (single name, so no unknown for_each keys under mocks),
    `allow_overwrite = true`, TTL 300; `aws_acm_certificate_validation.app` (`provider = aws.us_east_1`);
    A/AAAA alias records to `aws_cloudfront_distribution.main`.
  - `cdn.tf`: `aliases = [local.app_domain]`; replace `viewer_certificate` with the ACM block above.
  - `outputs.tf`: `app_url = "https://${local.app_domain}"`; keep `cloudfront_domain` (description: old address,
    still reachable).
  - `terraform.tfvars.example`: `domain_name = "example.com"`.
  - Other app test files: `domain_name` in `variables {}` and the aliased mock provider.

- [ ] **Step 4: Run, expect PASS** — `terraform fmt -check -recursive && terraform validate && terraform test` (all app tests green).

- [ ] **Step 5: Hand over for review; user commits.**

### Task 3: Docs and runbook

**Files:**
- Create: `docs/aws/custom-domain-runbook.md`
- Modify: `README.md` (architecture section, infra table rows for foundation/app), `docs/aws/aws-architecture-overview.md`
  (remove "own domain / ACM certificate" and the TLS remark from the backlog line ~63, describe zone + certificate),
  `PROJECT-STATUS.md` (short entry; backlog item "viewer TLS minimum" done once live)

- [ ] **Step 1: Runbook** (English, short), two sections:
  - *First setup:* buy domain (2FA, auto-renew, transfer lock) → `domain_name` in both `terraform.tfvars` →
    foundation `plan`/`apply` → enter the four `name_servers` at the registrar → check delegation
    (`dig +short NS <domain>` returns the AWS servers) → app `plan`/`apply` → live check (HTTPS, TLS 1.2+, login,
    create an access link while on the new host, open it).
  - *New AWS account:* same order; name servers change, so they must be entered at the registrar again; until then
    the domain is offline. Old access links on the new domain keep working once DNS points to the new account.
- [ ] **Step 2: README / architecture overview / PROJECT-STATUS** as listed; domain always as `<domain>` placeholder.
- [ ] **Step 3: Privacy policy check**: DNS stays at AWS (already named as processor in section 3), the registrar gets
  no visitor data → no change expected. Record the result in PROJECT-STATUS; if a change is needed, both languages.
- [ ] **Step 4: Leak check** — `git grep -n -i "<real domain>"` run by the user (Claude does not know the name) and
  `git grep -n "cloudfront_default_certificate = true"` → no hits.
- [ ] **Step 5: Hand over for review; user commits.**

### Rollout (user, one step per message)

Exactly the runbook's *First setup*, after the branch is merged or from the branch (Terraform does not depend on the
merge). Then PR and merge by the user.
