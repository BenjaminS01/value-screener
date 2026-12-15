package com.valuescreener.security.accesslink;

import com.valuescreener.security.auth.AuthUserView;
import com.valuescreener.security.auth.LoginAudit;
import com.valuescreener.security.auth.SessionLogin;
import com.valuescreener.security.edge.ClientIpResolver;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Exchanges a guest link code for a USER session. */
@RestController
@RequestMapping("/api/auth")
public class AccessLinkAuthController {

    private final AccessLinkService service;
    private final SessionLogin sessionLogin;
    private final ClientIpResolver ipResolver;

    public AccessLinkAuthController(AccessLinkService service, SessionLogin sessionLogin, ClientIpResolver ipResolver) {
        this.service = service;
        this.sessionLogin = sessionLogin;
        this.ipResolver = ipResolver;
    }

    @PostMapping("/access-link")
    public ResponseEntity<?> redeem(@Valid @RequestBody RedeemRequest body, Authentication current,
                                    HttpServletRequest request, HttpServletResponse response) {
        // An admin opening a guest link keeps the admin session.
        if (isAdmin(current)) {
            return ResponseEntity.ok(AuthUserView.of(current));
        }
        String ip = ipResolver.resolve(request);
        Optional<AccessLink> link = service.redeem(body.code());
        if (link.isEmpty()) {
            LoginAudit.failure(null, ip, "ACCESS_LINK_INVALID");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid access link"));
        }
        Authentication guest = UsernamePasswordAuthenticationToken.authenticated(
                AccessLinkSessions.sessionName(link.get().id()), null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        sessionLogin.establish(guest, request, response);
        LoginAudit.accessLinkSuccess(link.get().id(), ip);
        return ResponseEntity.ok(AuthUserView.of(guest));
    }

    private static boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)
                && authentication.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
