package com.valuescreener.security.accesslink;

import com.valuescreener.SecuritySliceTestConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AccessLinkAdminController.class)
@Import(SecuritySliceTestConfig.class)
class AccessLinkAdminControllerTest {

    private static final String URL = "/api/admin/access-links";
    private static final AccessLink LINK = new AccessLink("0123456789ab", "Some guest",
            Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-02-01T00:00:00Z"), null);

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AccessLinkService service;

    @Test
    void adminCreates201WithCode() throws Exception {
        when(service.create("Some guest", 30)).thenReturn(new AccessLinkService.Created(LINK, "the-code"));

        mockMvc.perform(post(URL).with(user("admin").roles("ADMIN")).with(csrf())
                        .contentType("application/json").content("{\"label\":\"Some guest\",\"validDays\":30}"))
                .andExpect(status().isCreated())
                .andExpect(content().json("{\"id\":\"0123456789ab\",\"label\":\"Some guest\","
                        + "\"createdAt\":\"2026-01-01T00:00:00Z\",\"validUntil\":\"2026-02-01T00:00:00Z\","
                        + "\"code\":\"the-code\"}", true));
    }

    @Test
    void invalidDays400() throws Exception {
        when(service.create(any(), anyInt())).thenThrow(new IllegalArgumentException("Validity must be 1 to 90 days"));

        mockMvc.perform(post(URL).with(user("admin").roles("ADMIN")).with(csrf())
                        .contentType("application/json").content("{\"label\":\"Some guest\",\"validDays\":91}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("{\"error\":\"Validity must be 1 to 90 days\"}", true));
    }

    @Test
    void missingFields400() throws Exception {
        mockMvc.perform(post(URL).with(user("admin").roles("ADMIN")).with(csrf())
                        .contentType("application/json").content("{\"label\":\"Some guest\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
        mockMvc.perform(post(URL).with(user("admin").roles("ADMIN")).with(csrf())
                        .contentType("application/json").content("{\"validDays\":30}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        verify(service, never()).create(any(), anyInt());
    }

    @Test
    void adminListsWithoutCode() throws Exception {
        when(service.list()).thenReturn(List.of(LINK));

        mockMvc.perform(get(URL).with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(content().json("[{\"id\":\"0123456789ab\",\"label\":\"Some guest\","
                        + "\"createdAt\":\"2026-01-01T00:00:00Z\",\"validUntil\":\"2026-02-01T00:00:00Z\","
                        + "\"lastUsedAt\":null}]", true))
                .andExpect(jsonPath("$[0].code").doesNotExist());
    }

    @Test
    void adminRevokes204() throws Exception {
        when(service.revoke("0123456789ab")).thenReturn(true);

        mockMvc.perform(delete(URL + "/0123456789ab").with(user("admin").roles("ADMIN")).with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void revokeUnknown404() throws Exception {
        when(service.revoke("unknown")).thenReturn(false);

        mockMvc.perform(delete(URL + "/unknown").with(user("admin").roles("ADMIN")).with(csrf()))
                .andExpect(status().isNotFound());
    }

    @Test
    void userGetsForbiddenOnAllThree() throws Exception {
        mockMvc.perform(get(URL).with(user("alice").roles("USER")))
                .andExpect(status().isForbidden());
        mockMvc.perform(post(URL).with(user("alice").roles("USER")).with(csrf())
                        .contentType("application/json").content("{\"label\":\"Some guest\",\"validDays\":30}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete(URL + "/0123456789ab").with(user("alice").roles("USER")).with(csrf()))
                .andExpect(status().isForbidden());

        verifyNoInteractions(service);
    }

    @Test
    void anonymousGets401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
        verifyNoInteractions(service);
    }
}
