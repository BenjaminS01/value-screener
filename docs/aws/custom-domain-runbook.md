# Runbook: own domain

The app is served at `https://value-screener.<domain>`. The DNS zone for `<domain>` lives in Route 53
(`infra/foundation`), the certificate and the CloudFront alias in `infra/app`. The real domain is only in the
gitignored `terraform.tfvars` of both stacks (`domain_name = "<domain>"`: apex, lowercase, no trailing dot, no `www.`).
Costs: hosted zone about 0.50 USD/month, public ACM certificates are free, the registrar charges its own yearly fee.

## First setup

1. Buy the domain at a registrar. Turn on 2FA, auto-renew and the transfer lock.
2. Set `domain_name` in `infra/foundation/terraform.tfvars` and `infra/app/terraform.tfvars`.
3. `infra/foundation`: `terraform plan`, then `apply` (both stacks are applied with the Admin role in the ops
   environment, like all Terraform runs). Note the output `name_servers` (four servers).
4. At the registrar, enter exactly these four name servers for the domain.
5. Check the delegation until it shows the AWS servers (can take minutes to hours):
   `dig +short NS <domain>`
6. `infra/app`: `terraform plan`, then `apply`. The first apply waits for the certificate validation, which only
   succeeds once step 5 is done; otherwise it times out. Run it again after the delegation works. A certificate
   still pending after 72 hours fails permanently; then run `terraform apply -replace=aws_acm_certificate.app`.
7. Live check:
   - `https://value-screener.<domain>` loads over HTTPS, certificate matches the host, TLS 1.2 or higher.
   - Log in with a password user.
   - Create an access link while on the new host, open it in a private window.
   - The old CloudFront address (output `cloudfront_domain`) still answers.

## New AWS account

Same order as above, with one extra step before the `infra/app` apply: an alternate domain name can belong to only
one CloudFront distribution worldwide. If the old account's distribution still carries `value-screener.<domain>`,
remove the alias there first (destroy the old `infra/app` or apply it without the alias); otherwise the apply
fails with `CNAMEAlreadyExists`. A new zone gets new name servers, so they must be entered at the registrar again (step 4).
Until then the domain is offline. Old access links work again once the table data is restored in the new account
and DNS points to it.

The old account's zone is protected by `prevent_destroy` and keeps costing about 0.50 USD/month until it is deleted on
purpose (remove the lifecycle block, or `terraform state rm` plus manual delete).
