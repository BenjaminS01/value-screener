package com.valuescreener.security.accesslink;

/** Naming of guest sessions: the authentication name is {@code access-link:<id>}, never shown in the UI. */
public final class AccessLinkSessions {

    public static final String PREFIX = "access-link:";

    private AccessLinkSessions() {
    }

    public static String sessionName(String id) {
        return PREFIX + id;
    }

    public static boolean isGuest(String sessionName) {
        return sessionName != null && sessionName.startsWith(PREFIX);
    }
}
