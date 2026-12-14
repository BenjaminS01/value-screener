package com.valuescreener.security.accesslink;

import java.time.Instant;

/** A guest access link as stored: the code itself is never kept, only its hash (the id is the hash prefix). */
public record AccessLink(String id, String label, Instant createdAt, Instant validUntil, Instant lastUsedAt) {
}
