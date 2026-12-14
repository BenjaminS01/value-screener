package com.valuescreener.security.accesslink;

import com.valuescreener.MutableClock;
import com.valuescreener.persistence.DynamoProperties;
import com.valuescreener.persistence.DynamoTableInitializer;
import com.valuescreener.persistence.DynamoTestSupport;
import com.valuescreener.security.machinetoken.TokenHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AccessLinkServiceTest extends DynamoTestSupport {

    private final DynamoDbClient client = newClient();
    private final MutableClock clock = new MutableClock();
    private AccessLinkStore store;
    private AccessLinkService service;

    @BeforeEach
    void setUp() {
        clock.advance(Duration.between(clock.instant(), Instant.now()));
        DynamoProperties dynamo = new DynamoProperties(freshTableName(), endpoint(), "eu-central-1", true);
        new DynamoTableInitializer(client, dynamo).run(null);
        store = new AccessLinkStore(client, dynamo, clock);
        service = new AccessLinkService(store, clock);
    }

    @Test
    void createReturns43CharBase64UrlCode() {
        AccessLinkService.Created created = service.create("Guest", 30);

        assertThat(created.code()).matches("[A-Za-z0-9_-]{43}");
        assertThat(store.findByCodeHash(TokenHasher.sha256Hex(created.code()))).isPresent();
        assertThat(created.link().id()).isEqualTo(TokenHasher.sha256Hex(created.code()).substring(0, 12));
        assertThat(created.link().validUntil()).isAfter(clock.instant().plus(Duration.ofDays(29)));
        assertThat(service.create("Guest", 30).code()).isNotEqualTo(created.code());
    }

    @Test
    void createRejectsBadDaysAndLabels() {
        assertThatThrownBy(() -> service.create("ok", 0)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("ok", 91)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("   ", 5)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create(null, 5)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("x".repeat(61), 5)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("a\nb", 5)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("a\u2028b", 5)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void createAcceptsBoundariesAndTrimsLabel() {
        assertThat(service.create("  padded  ", 1).link().label()).isEqualTo("padded");
        assertThat(service.create("x".repeat(60), 90).link().label()).hasSize(60);
    }

    @Test
    void redeemValidCodeMarksUsed() {
        AccessLinkService.Created created = service.create("Guest", 5);
        assertThat(created.link().lastUsedAt()).isNull();

        AccessLink redeemed = service.redeem(created.code()).orElseThrow();

        assertThat(redeemed.id()).isEqualTo(created.link().id());
        assertThat(store.findByCodeHash(TokenHasher.sha256Hex(created.code())).orElseThrow().lastUsedAt()).isNotNull();
    }

    @Test
    void redeemUnknownCodeIsEmpty() {
        assertThat(service.redeem("nope")).isEmpty();
    }

    @Test
    void redeemRevokedCodeIsEmpty() {
        AccessLinkService.Created created = service.create("Guest", 5);
        assertThat(service.revoke(created.link().id())).isTrue();

        assertThat(service.redeem(created.code())).isEmpty();
        assertThat(service.list()).isEmpty();
    }

    @Test
    void redeemAfterValidUntilIsEmpty() {
        AccessLinkService.Created created = service.create("Guest", 1);
        clock.advance(Duration.ofDays(1).plusSeconds(1));

        assertThat(service.redeem(created.code())).isEmpty();
    }
}
