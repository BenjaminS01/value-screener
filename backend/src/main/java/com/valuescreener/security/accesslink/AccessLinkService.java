package com.valuescreener.security.accesslink;

import com.valuescreener.security.machinetoken.TokenHasher;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

/** Creates, redeems and revokes guest access links. Only the hash of a code is stored. */
@Service
public class AccessLinkService {

    public record Created(AccessLink link, String code) {
    }

    static final int MAX_DAYS = 90;
    static final int MAX_LABEL = 60;
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}\\u2028\\u2029]");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AccessLinkStore store;
    private final Clock clock;

    public AccessLinkService(AccessLinkStore store, Clock clock) {
        this.store = store;
        this.clock = clock;
    }

    public Created create(String label, int validDays) {
        if (validDays < 1 || validDays > MAX_DAYS) {
            throw new IllegalArgumentException("Validity must be 1 to " + MAX_DAYS + " days");
        }
        String clean = label == null ? "" : label.trim();
        if (clean.isEmpty() || clean.length() > MAX_LABEL || CONTROL_CHARS.matcher(clean).find()) {
            throw new IllegalArgumentException("Label must be 1 to " + MAX_LABEL + " characters without control characters");
        }
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String hash = TokenHasher.sha256Hex(code);
        Instant now = clock.instant();
        Instant validUntil = now.plus(Duration.ofDays(validDays));
        store.create(hash, clean, now, validUntil);
        return new Created(new AccessLink(hash.substring(0, 12), clean, now, validUntil, null), code);
    }

    /** The link for a valid, live code; marks it as used. */
    public Optional<AccessLink> redeem(String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        String hash = TokenHasher.sha256Hex(code);
        Optional<AccessLink> link = store.findByCodeHash(hash)
                .filter(l -> l.validUntil().isAfter(clock.instant()));
        link.ifPresent(l -> store.markUsed(hash, clock.instant()));
        return link;
    }

    public List<AccessLink> list() {
        return store.list();
    }

    public boolean revoke(String id) {
        return store.delete(id);
    }
}
