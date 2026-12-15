package com.valuescreener.security.accesslink;

import java.time.Instant;

public record AccessLinkView(String id, String label, Instant createdAt, Instant validUntil, Instant lastUsedAt) {

    static AccessLinkView of(AccessLink link) {
        return new AccessLinkView(link.id(), link.label(), link.createdAt(), link.validUntil(), link.lastUsedAt());
    }
}
