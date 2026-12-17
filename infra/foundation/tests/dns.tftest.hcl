# Runs without AWS: the provider is mocked, nothing is created.
mock_provider "aws" {}

variables {
  alert_email = "alerts@example.com"
  domain_name = "example.com"
}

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
  command = plan

  variables {
    domain_name = "www.Example.com."
  }

  expect_failures = [var.domain_name]
}

run "rejects_www_prefix" {
  command = plan

  variables {
    domain_name = "www.example.com"
  }

  expect_failures = [var.domain_name]
}

run "rejects_name_without_dot" {
  command = plan

  variables {
    domain_name = "example"
  }

  expect_failures = [var.domain_name]
}

run "rejects_uppercase" {
  command = plan

  variables {
    domain_name = "Example.com"
  }

  expect_failures = [var.domain_name]
}

run "rejects_trailing_dot" {
  command = plan

  variables {
    domain_name = "example.com."
  }

  expect_failures = [var.domain_name]
}
