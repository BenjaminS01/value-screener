package com.valuescreener.security.auth;

import com.valuescreener.security.accesslink.AccessLinkSessions;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;

public record AuthUserView(String username, Role role, boolean guest) {

    static final String GUEST_NAME = "Guest";

    /** The view of a session; a guest session shows the neutral name, never its internal one. */
    public static AuthUserView of(Authentication authentication) {
        Role role = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(a -> a.startsWith("ROLE_"))
                .map(a -> Role.valueOf(a.substring("ROLE_".length())))
                .findFirst()
                .orElseThrow();
        boolean guest = AccessLinkSessions.isGuest(authentication.getName());
        return new AuthUserView(guest ? GUEST_NAME : authentication.getName(), role, guest);
    }
}
