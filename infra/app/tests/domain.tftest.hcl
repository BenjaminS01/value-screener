# Runs without AWS: the providers are mocked, nothing is created.
mock_provider "aws" {
  # Computed values (ARNs, ids, domains) get the mock defaults already during plan, so they can be asserted.
  override_during = plan

  mock_resource "aws_apigatewayv2_api" {
    defaults = {
      execution_arn = "arn:aws:execute-api:eu-central-1:123456789012:abcde12345"
      api_endpoint  = "https://abcde12345.execute-api.eu-central-1.amazonaws.com"
    }
  }

  mock_resource "aws_s3_bucket" {
    defaults = {
      arn                         = "arn:aws:s3:::value-screener-frontend-123456789012"
      bucket_regional_domain_name = "value-screener-frontend-123456789012.s3.eu-central-1.amazonaws.com"
    }
  }

  mock_resource "aws_cloudfront_distribution" {
    defaults = {
      arn            = "arn:aws:cloudfront::123456789012:distribution/EDFDVBD6EXAMPLE"
      domain_name    = "d111111abcdef8.cloudfront.net"
      hosted_zone_id = "Z2FDTNDATAQYW2"
    }
  }

  mock_resource "aws_cloudfront_origin_request_policy" {
    defaults = {
      id = "api-origin-request-policy-id"
    }
  }

  mock_resource "aws_cloudfront_response_headers_policy" {
    defaults = {
      id = "security-headers-policy-id"
    }
  }

  mock_resource "aws_cloudfront_origin_access_control" {
    defaults = {
      id = "frontend-oac-id"
    }
  }

  mock_resource "aws_lambda_alias" {
    defaults = {
      arn = "arn:aws:lambda:eu-central-1:123456789012:function:value-screener-backend:live"
    }
  }

  mock_data "aws_route53_zone" {
    defaults = {
      zone_id = "Z0123456789EXAMPLE"
      name    = "example.com"
    }
  }

  mock_data "aws_caller_identity" {
    defaults = {
      account_id = "123456789012"
    }
  }

  mock_data "aws_iam_role" {
    defaults = {
      name = "value-screener-backend"
      arn  = "arn:aws:iam::123456789012:role/value-screener-backend"
    }
  }

  mock_data "aws_dynamodb_table" {
    defaults = {
      name = "value-screener"
      arn  = "arn:aws:dynamodb:eu-central-1:123456789012:table/value-screener"
    }
  }
}

mock_provider "random" {
  override_during = plan

  mock_resource "random_password" {
    defaults = {
      result = "test-origin-secret"
    }
  }
}

# CloudFront only accepts certificates from us-east-1, so the certificate lives under the aliased provider.
mock_provider "aws" {
  alias           = "us_east_1"
  override_during = plan

  # certificate_arn of the validation resource is an input (the certificate's arn), so the arn is mocked here;
  # the validation mock below only covers attributes the provider computes.
  mock_resource "aws_acm_certificate" {
    defaults = {
      arn = "arn:aws:acm:us-east-1:123456789012:certificate/test"
      domain_validation_options = [
        {
          domain_name           = "value-screener.example.com"
          resource_record_name  = "_abc123.value-screener.example.com."
          resource_record_type  = "CNAME"
          resource_record_value = "_def456.acm-validations.aws."
        }
      ]
    }
  }

  mock_resource "aws_acm_certificate_validation" {
    defaults = {
      certificate_arn = "arn:aws:acm:us-east-1:123456789012:certificate/test"
    }
  }
}

variables {
  admin_username = "admin-test"
  domain_name    = "example.com"
}

run "certificate_only_for_the_app_host" {
  command = plan

  assert {
    condition     = aws_acm_certificate.app.domain_name == "value-screener.example.com"
    error_message = "The certificate is for the app host only (no wildcard, no apex)."
  }

  assert {
    condition     = aws_acm_certificate.app.validation_method == "DNS"
    error_message = "DNS validation (the zone is in Route 53)."
  }

  # Under mocks the provider-computed SAN set is not reliable; what the config controls is that it sets none itself.
  assert {
    condition     = length(coalesce(aws_acm_certificate.app.subject_alternative_names, [])) == 0
    error_message = "No subject alternative names."
  }
}

run "validation_record_in_the_zone" {
  command = plan

  assert {
    condition = (
      aws_route53_record.cert_validation.zone_id == "Z0123456789EXAMPLE"
      && aws_route53_record.cert_validation.type == "CNAME"
      && aws_route53_record.cert_validation.name == "_abc123.value-screener.example.com."
      && toset(aws_route53_record.cert_validation.records) == toset(["_def456.acm-validations.aws."])
    )
    error_message = "One CNAME in the zone, taken from the certificate's validation option."
  }
}

run "cloudfront_uses_the_validated_certificate" {
  command = plan

  assert {
    condition     = aws_cloudfront_distribution.main.aliases == toset(["value-screener.example.com"])
    error_message = "The distribution answers to the app host."
  }

  assert {
    condition = (
      aws_cloudfront_distribution.main.viewer_certificate[0].acm_certificate_arn == "arn:aws:acm:us-east-1:123456789012:certificate/test"
      && aws_cloudfront_distribution.main.viewer_certificate[0].ssl_support_method == "sni-only"
      && aws_cloudfront_distribution.main.viewer_certificate[0].minimum_protocol_version == "TLSv1.2_2021"
      && aws_cloudfront_distribution.main.viewer_certificate[0].cloudfront_default_certificate == false
    )
    error_message = "Certificate comes from the validation resource (not yet-pending), SNI only, TLS 1.2 minimum, no default certificate."
  }
}

run "alias_records_a_and_aaaa" {
  command = plan

  assert {
    condition     = toset(keys(aws_route53_record.app)) == toset(["A", "AAAA"])
    error_message = "IPv4 and IPv6 alias records."
  }

  assert {
    condition = alltrue([
      for r in aws_route53_record.app : (
        r.name == "value-screener.example.com"
        && r.zone_id == "Z0123456789EXAMPLE"
        && one(r.alias).name == "d111111abcdef8.cloudfront.net"
        && one(r.alias).zone_id == "Z2FDTNDATAQYW2"
        && one(r.alias).evaluate_target_health == false
      )
    ])
    error_message = "Both records point at the distribution; health evaluation is not supported for CloudFront."
  }
}

run "app_url_output" {
  command = plan

  assert {
    condition     = output.app_url == "https://value-screener.example.com"
    error_message = "app_url is the https address of the app host."
  }
}

run "rejects_badly_typed_domains" {
  command = plan

  variables {
    domain_name = "www.example.com"
  }

  expect_failures = [var.domain_name]
}
