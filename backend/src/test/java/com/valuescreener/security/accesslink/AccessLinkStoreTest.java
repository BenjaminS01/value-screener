package com.valuescreener.security.accesslink;

import com.valuescreener.MutableClock;
import com.valuescreener.persistence.DynamoProperties;
import com.valuescreener.persistence.DynamoTableInitializer;
import com.valuescreener.persistence.DynamoTestSupport;
import com.valuescreener.security.machinetoken.TokenHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;
import software.amazon.awssdk.services.dynamodb.model.GetItemRequest;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AccessLinkStoreTest extends DynamoTestSupport {

    private final DynamoDbClient client = newClient();
    private final MutableClock clock = new MutableClock();
    private DynamoProperties dynamo;
    private AccessLinkStore store;

    @BeforeEach
    void setUp() {
        // DynamoDB Local deletes items whose ttl is really in the past: run the app clock at real time.
        clock.advance(Duration.between(clock.instant(), Instant.now()));
        dynamo = new DynamoProperties(freshTableName(), endpoint(), "eu-central-1", true);
        new DynamoTableInitializer(client, dynamo).run(null);
        store = new AccessLinkStore(client, dynamo, clock);
    }

    private static String hash(String code) {
        return TokenHasher.sha256Hex(code);
    }

    private Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.MILLIS);
    }

    private Map<String, AttributeValue> rawItem(String codeHash) {
        return client.getItem(GetItemRequest.builder().tableName(dynamo.tableName()).consistentRead(true)
                .key(Map.of("pk", AttributeValue.fromS("ACCESSLINK"), "sk", AttributeValue.fromS(codeHash)))
                .build()).item();
    }

    @Test
    void createThenFindReturnsLink() {
        Instant created = now();
        Instant until = created.plus(Duration.ofDays(30));
        store.create(hash("a"), "Guest one", created, until);

        AccessLink link = store.findByCodeHash(hash("a")).orElseThrow();
        assertThat(link.id()).isEqualTo(hash("a").substring(0, 12));
        assertThat(link.label()).isEqualTo("Guest one");
        assertThat(link.createdAt()).isEqualTo(created);
        assertThat(link.validUntil()).isEqualTo(until);
        assertThat(link.lastUsedAt()).isNull();
        assertThat(rawItem(hash("a")).get("ttl").n()).isEqualTo(Long.toString(until.getEpochSecond()));
    }

    @Test
    void findIgnoresExpiredItem() {
        store.create(hash("a"), "Old", now().minusSeconds(100), now().minusSeconds(1));
        assertThat(rawItem(hash("a"))).isNotEmpty();
        assertThat(store.findByCodeHash(hash("a"))).isEmpty();
    }

    @Test
    void findUnknownIsEmpty() {
        assertThat(store.findByCodeHash(hash("nothing"))).isEmpty();
    }

    @Test
    void markUsedSetsLastUsed() {
        store.create(hash("a"), "G", now(), now().plus(Duration.ofDays(1)));
        Instant at = now().plusSeconds(5);
        store.markUsed(hash("a"), at);
        assertThat(store.findByCodeHash(hash("a")).orElseThrow().lastUsedAt()).isEqualTo(at);
    }

    @Test
    void markUsedOnDeletedItemCreatesNothing() {
        store.create(hash("a"), "G", now(), now().plus(Duration.ofDays(1)));
        String id = hash("a").substring(0, 12);
        assertThat(store.delete(id)).isTrue();

        store.markUsed(hash("a"), now());

        assertThat(store.findByCodeHash(hash("a"))).isEmpty();
        assertThat(rawItem(hash("a"))).isEmpty();
    }

    @Test
    void listReturnsNewestFirstWithoutExpired() {
        Instant base = now();
        Instant until = base.plus(Duration.ofDays(5));
        store.create(hash("old"), "Old", base.minusSeconds(30), until);
        store.create(hash("new"), "New", base.minusSeconds(10), until);
        store.create(hash("mid"), "Mid", base.minusSeconds(20), until);
        store.create(hash("gone"), "Expired", base.minusSeconds(40), base.minusSeconds(1));

        assertThat(store.list()).extracting(AccessLink::label).containsExactly("New", "Mid", "Old");
    }

    @Test
    void deleteByIdRemovesItem() {
        store.create(hash("a"), "G", now(), now().plus(Duration.ofDays(1)));
        store.create(hash("b"), "H", now(), now().plus(Duration.ofDays(1)));

        assertThat(store.delete(hash("a").substring(0, 12))).isTrue();
        assertThat(store.findByCodeHash(hash("a"))).isEmpty();
        assertThat(store.findByCodeHash(hash("b"))).isPresent();
        assertThat(store.delete("000000000000")).isFalse();
        assertThat(store.delete("")).isFalse();
    }
}
