package com.valuescreener.security.accesslink;

import com.valuescreener.persistence.DynamoProperties;
import com.valuescreener.persistence.TableDefinition;
import com.valuescreener.persistence.Ttl;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;
import software.amazon.awssdk.services.dynamodb.model.ConditionalCheckFailedException;
import software.amazon.awssdk.services.dynamodb.model.DeleteItemRequest;
import software.amazon.awssdk.services.dynamodb.model.GetItemRequest;
import software.amazon.awssdk.services.dynamodb.model.PutItemRequest;
import software.amazon.awssdk.services.dynamodb.model.QueryRequest;
import software.amazon.awssdk.services.dynamodb.model.UpdateItemRequest;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Guest access links in DynamoDB: pk = "ACCESSLINK", sk = SHA-256 hex of the code; attributes label,
 * createdAt, validUntil, lastUsedAt (epoch millis) and ttl (= validUntil in seconds). The id shown to the
 * admin is the first 12 hex characters of the hash. Reads treat an item whose ttl has passed as absent,
 * because DynamoDB deletes expired items late.
 */
@Component
public class AccessLinkStore {

    private static final String PARTITION = "ACCESSLINK";
    private static final int ID_LENGTH = 12;
    private static final Pattern ID = Pattern.compile("[0-9a-f]{" + ID_LENGTH + "}");

    private final DynamoDbClient dynamo;
    private final String table;
    private final Clock clock;

    public AccessLinkStore(DynamoDbClient dynamo, DynamoProperties props, Clock clock) {
        this.dynamo = dynamo;
        this.table = props.tableName();
        this.clock = clock;
    }

    public void create(String codeHash, String label, Instant createdAt, Instant validUntil) {
        Map<String, AttributeValue> item = new HashMap<>(key(codeHash));
        item.put("label", AttributeValue.fromS(label));
        item.put("createdAt", millis(createdAt));
        item.put("validUntil", millis(validUntil));
        item.put(TableDefinition.TTL, AttributeValue.fromN(Long.toString(Ttl.epochSeconds(validUntil))));
        dynamo.putItem(PutItemRequest.builder().tableName(table).item(item)
                .conditionExpression("attribute_not_exists(pk)").build());
    }

    public Optional<AccessLink> findByCodeHash(String codeHash) {
        Map<String, AttributeValue> item = dynamo.getItem(GetItemRequest.builder().tableName(table)
                .key(key(codeHash)).consistentRead(true).build()).item();
        return item.isEmpty() || expired(item) ? Optional.empty() : Optional.of(toLink(item));
    }

    /** Sets lastUsedAt; does nothing when the item is gone, so a revoked link is not recreated. */
    public void markUsed(String codeHash, Instant at) {
        try {
            dynamo.updateItem(UpdateItemRequest.builder().tableName(table).key(key(codeHash))
                    .updateExpression("SET lastUsedAt = :at")
                    .conditionExpression("attribute_exists(pk)")
                    .expressionAttributeValues(Map.of(":at", millis(at)))
                    .build());
        } catch (ConditionalCheckFailedException e) {
            // revoked or expired and deleted in the meantime
        }
    }

    /** Live links, newest first. */
    public List<AccessLink> list() {
        return dynamo.queryPaginator(QueryRequest.builder().tableName(table).consistentRead(true)
                        .keyConditionExpression("pk = :pk")
                        .expressionAttributeValues(Map.of(":pk", AttributeValue.fromS(PARTITION))).build())
                .items().stream()
                .filter(item -> !expired(item))
                .map(AccessLinkStore::toLink)
                .sorted(Comparator.comparing(AccessLink::createdAt).reversed())
                .toList();
    }

    /** Deletes the link with this id (hash prefix); false when there is none. */
    public boolean delete(String id) {
        if (id == null || !ID.matcher(id).matches()) {
            return false;
        }
        List<Map<String, AttributeValue>> matches = dynamo.query(QueryRequest.builder().tableName(table)
                .consistentRead(true)
                .keyConditionExpression("pk = :pk AND begins_with(sk, :id)")
                .expressionAttributeValues(Map.of(":pk", AttributeValue.fromS(PARTITION),
                        ":id", AttributeValue.fromS(id))).build()).items();
        if (matches.isEmpty()) {
            return false;
        }
        for (Map<String, AttributeValue> match : matches) {
            dynamo.deleteItem(DeleteItemRequest.builder().tableName(table)
                    .key(key(match.get(TableDefinition.SK).s())).build());
        }
        return true;
    }

    private boolean expired(Map<String, AttributeValue> item) {
        AttributeValue ttl = item.get(TableDefinition.TTL);
        return ttl != null && Ttl.isExpired(Long.parseLong(ttl.n()), clock.instant());
    }

    private static AccessLink toLink(Map<String, AttributeValue> item) {
        AttributeValue lastUsed = item.get("lastUsedAt");
        return new AccessLink(
                item.get(TableDefinition.SK).s().substring(0, ID_LENGTH),
                item.get("label").s(),
                instant(item.get("createdAt")),
                instant(item.get("validUntil")),
                lastUsed == null ? null : instant(lastUsed));
    }

    private static Instant instant(AttributeValue millis) {
        return Instant.ofEpochMilli(Long.parseLong(millis.n()));
    }

    private static AttributeValue millis(Instant instant) {
        return AttributeValue.fromN(Long.toString(instant.toEpochMilli()));
    }

    private static Map<String, AttributeValue> key(String codeHash) {
        return Map.of(TableDefinition.PK, AttributeValue.fromS(PARTITION),
                TableDefinition.SK, AttributeValue.fromS(codeHash));
    }
}
