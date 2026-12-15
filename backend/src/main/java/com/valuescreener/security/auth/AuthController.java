package com.valuescreener.security.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.CompositeLogoutHandler;
import org.springframework.security.web.authentication.logout.LogoutHandler;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.csrf.CsrfLogoutHandler;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import com.valuescreener.security.edge.ClientIpResolver;
import com.valuescreener.security.throttle.LoginAttemptGuard;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SessionLogin sessionLogin;
    private final CsrfTokenRepository csrfTokenRepository;
    private final LogoutHandler logoutHandler;
    private final LoginAttemptGuard guard;
    private final ClientIpResolver ipResolver;
    private final AccountRegistry accountRegistry;

    public AuthController(UserDetailsService userDetailsService,
                          PasswordEncoder passwordEncoder,
                          CsrfTokenRepository csrfTokenRepository,
                          LoginAttemptGuard guard,
                          ClientIpResolver ipResolver,
                          AccountRegistry accountRegistry,
                          SessionLogin sessionLogin) {
        this.sessionLogin = sessionLogin;
        this.guard = guard;
        this.ipResolver = ipResolver;
        this.accountRegistry = accountRegistry;
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        this.authenticationManager = new ProviderManager(provider);
        this.csrfTokenRepository = csrfTokenRepository;
        this.logoutHandler = new CompositeLogoutHandler(
                new SecurityContextLogoutHandler(), new CsrfLogoutHandler(csrfTokenRepository));
    }

    @GetMapping("/csrf")
    public CsrfTokenView csrf(HttpServletRequest request, HttpServletResponse response) {
        // Loads the raw token from the cookie, or generates it and sets the cookie. The raw value is what
        // the SPA must send in the header (the request attribute holds an XOR-masked value).
        CsrfToken token = csrfTokenRepository.loadDeferredToken(request, response).get();
        return new CsrfTokenView(token.getHeaderName(), token.getToken());
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest login,
                                   HttpServletRequest request, HttpServletResponse response) throws IOException {
        String username = AccountRegistry.normalize(login.username());
        String ip = ipResolver.resolve(request);
        // An account lock gives the same answer as a wrong password, so it reveals nothing.
        if (guard.isAccountLocked(username)) {
            LoginAudit.failure(username, ip, "ACCOUNT_LOCKED");
            // Do the same BCrypt work as a real attempt so response time does not reveal the lock; the
            // outcome is discarded, even a correct password is not accepted.
            try {
                authenticationManager.authenticate(
                        UsernamePasswordAuthenticationToken.unauthenticated(username, login.password()));
            } catch (AuthenticationException ignored) {
                // expected for wrong passwords
            }
            return invalidCredentials();
        }
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(username, login.password()));
        } catch (AuthenticationException e) {
            if (accountRegistry.exists(username)) {
                guard.recordFailure(username);
            }
            LoginAudit.failure(username, ip, "BAD_CREDENTIALS");
            return invalidCredentials();
        }
        guard.recordSuccess(username);
        LoginAudit.success(username, ip);
        sessionLogin.establish(authentication, request, response);
        return ResponseEntity.ok(AuthUserView.of(authentication));
    }

    private static ResponseEntity<?> invalidCredentials() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(java.util.Map.of("error", "Invalid username or password"));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(Authentication authentication,
                                       HttpServletRequest request, HttpServletResponse response) {
        logoutHandler.logout(request, response, authentication);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public AuthUserView me(Authentication authentication) {
        return AuthUserView.of(authentication);
    }
}
