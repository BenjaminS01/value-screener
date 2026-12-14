package com.valuescreener.security.accesslink;

import java.time.Instant;

/** Returned once on creation; the only response that contains the code. */
public record CreatedAccessLinkView(String id, String label, Instant createdAt, Instant validUntil, String code) {
}
