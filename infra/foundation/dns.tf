# DNS zone for the apex. Long-lived: its four name servers are entered once at the registrar.
resource "aws_route53_zone" "main" {
  name = var.domain_name

  lifecycle {
    # A re-created zone gets new name servers, which takes the domain offline until they are changed at the registrar.
    prevent_destroy = true
  }
}

# Only Amazon may issue certificates for the domain, and no wildcard certificates at all.
resource "aws_route53_record" "caa" {
  zone_id = aws_route53_zone.main.zone_id
  name    = var.domain_name
  type    = "CAA"
  ttl     = 3600
  records = ["0 issue \"amazon.com\"", "0 issuewild \";\""]
}
