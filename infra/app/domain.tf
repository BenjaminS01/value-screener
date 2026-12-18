# The app's own address: value-screener.<domain>. The hosted zone is created in foundation (its name servers are
# entered once at the registrar); app finds it by name, like the other foundation resources.
data "aws_route53_zone" "main" {
  name = var.domain_name
}

locals {
  app_domain = "value-screener.${var.domain_name}"
}

# Exactly the app host: no wildcard, no apex, no SANs.
resource "aws_acm_certificate" "app" {
  provider = aws.us_east_1

  domain_name       = local.app_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# One name means one validation option. A single record (no for_each) keeps the plan free of keys that are only
# known after the certificate exists.
resource "aws_route53_record" "cert_validation" {
  zone_id         = data.aws_route53_zone.main.zone_id
  name            = one(aws_acm_certificate.app.domain_validation_options).resource_record_name
  type            = one(aws_acm_certificate.app.domain_validation_options).resource_record_type
  records         = [one(aws_acm_certificate.app.domain_validation_options).resource_record_value]
  ttl             = 300
  allow_overwrite = true
}

# Waits until ACM has seen the record. CloudFront takes its certificate from here, never from the bare certificate,
# so it cannot get one that is not issued yet.
resource "aws_acm_certificate_validation" "app" {
  provider = aws.us_east_1

  certificate_arn         = aws_acm_certificate.app.arn
  validation_record_fqdns = [aws_route53_record.cert_validation.fqdn]
}

resource "aws_route53_record" "app" {
  for_each = toset(["A", "AAAA"])

  zone_id = data.aws_route53_zone.main.zone_id
  name    = local.app_domain
  type    = each.key

  alias {
    name                   = aws_cloudfront_distribution.main.domain_name
    zone_id                = aws_cloudfront_distribution.main.hosted_zone_id
    evaluate_target_health = false
  }
}
