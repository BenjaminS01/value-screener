package com.valuescreener.security.accesslink;

import com.valuescreener.MutableClock;
import com.valuescreener.SecuritySliceTestConfig;
import com.valuescreener.security.auth.AuthController;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({AccessLinkAuthController.class, AuthController.class})
@Import(SecuritySliceTestConfig.class)
class AccessLinkAuthControllerTest {

    private static final AccessLink LINK = new AccessLink("0123456789ab", "Some guest",
            Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-02-01T00:00:00Z"), null);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private MutableClock clock;

    @MockBean
    private AccessLinkService service;

    @BeforeEach
    void resetThrottleState() {
        clock.advance(Duration.ofHours(2));
    }

    private static RequestPostProcessor fromIp(String ip) {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    private ResultActions redeem(MockHttpSession session, String ip, String code) throws Exception {
        return mockMvc.perform(post("/api/auth/access-link").session(session).with(csrf()).with(fromIp(ip))
                .contentType("application/json").content("{\"code\":\"" + code + "\"}"));
    }

    @Test
    void validCodeCreatesUserSession() throws Exception {
        when(service.redeem("good-code")).thenReturn(Optional.of(LINK));
        MockHttpSession session = new MockHttpSession();

        redeem(session, "10.20.0.1", "good-code")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("Guest"))
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.guest").value(true))
                .andExpect(cookie().exists("XSRF-TOKEN"));

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"username\":\"Guest\",\"role\":\"USER\",\"guest\":true}", true));

        SecurityContext context = (SecurityContext) session.getAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        Authentication authentication = context.getAuthentication();
        assertThat(authentication.getName()).isEqualTo("access-link:0123456789ab");
        assertThat(authentication.getAuthorities()).extracting(Object::toString).containsExactly("ROLE_USER");
    }

    @Test
    void invalidCodeIs401WithSameMessage() throws Exception {
        when(service.redeem(any())).thenReturn(Optional.empty());

        redeem(new MockHttpSession(), "10.20.0.2", "unknown")
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"error\":\"Invalid access link\"}", true));
    }

    @Test
    void missingCsrfTokenIs403() throws Exception {
        when(service.redeem(any())).thenReturn(Optional.of(LINK));
        MockHttpSession session = new MockHttpSession();

        mockMvc.perform(post("/api/auth/access-link").session(session).with(fromIp("10.20.0.6"))
                        .contentType("application/json").content("{\"code\":\"good-code\"}"))
                .andExpect(status().isForbidden());

        verify(service, never()).redeem(any());
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void blankCodeIs400() throws Exception {
        redeem(new MockHttpSession(), "10.20.0.3", "")
                .andExpect(status().isBadRequest())
                .andExpect(content().json("{\"error\":\"Invalid request\"}", true));
        verify(service, never()).redeem(any());
    }

    @Test
    void adminSessionIsKept() throws Exception {
        when(service.redeem(any())).thenReturn(Optional.of(LINK));
        MockHttpSession session = new MockHttpSession();
        mockMvc.perform(post("/api/auth/login").session(session).with(csrf()).with(fromIp("10.20.0.4"))
                        .contentType("application/json")
                        .content("{\"username\":\"admin\",\"password\":\"admin-password-123456789\"}"))
                .andExpect(status().isOk());

        redeem(session, "10.20.0.5", "good-code")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.guest").value(false));

        verify(service, never()).redeem(any());
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void endpointIsIpThrottled() throws Exception {
        when(service.redeem(any())).thenReturn(Optional.empty());
        for (int i = 0; i < 5; i++) {
            redeem(new MockHttpSession(), "10.20.1.1", "x").andExpect(status().isUnauthorized());
        }
        redeem(new MockHttpSession(), "10.20.1.1", "x")
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "60"));
    }
}
