package com.valuescreener.security.accesslink;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** Admin-only management of guest access links (create, list, revoke). */
@RestController
@RequestMapping("/api/admin/access-links")
public class AccessLinkAdminController {

    private final AccessLinkService service;

    public AccessLinkAdminController(AccessLinkService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CreateAccessLinkRequest body) {
        if (body.label() == null || body.validDays() == null) {
            return badRequest("Label and validDays are required");
        }
        try {
            AccessLinkService.Created created = service.create(body.label(), body.validDays());
            AccessLink link = created.link();
            return ResponseEntity.status(HttpStatus.CREATED).body(new CreatedAccessLinkView(
                    link.id(), link.label(), link.createdAt(), link.validUntil(), created.code()));
        } catch (IllegalArgumentException e) {
            return badRequest(e.getMessage());
        }
    }

    @GetMapping
    public List<AccessLinkView> list() {
        return service.list().stream().map(AccessLinkView::of).toList();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> revoke(@PathVariable String id) {
        return service.revoke(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }

    private static ResponseEntity<Map<String, String>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("error", message));
    }
}
