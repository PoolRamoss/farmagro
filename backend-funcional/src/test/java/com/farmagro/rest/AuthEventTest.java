package com.farmagro.rest;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.AuthResponseDTO;
import com.farmagro.dto.BusinessEventDTO;
import com.farmagro.dto.LoginRequestDTO;
import com.farmagro.dto.RegisterRequestDTO;
import com.farmagro.service.AuthService;
import com.farmagro.service.BusinessEventService;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AuthEventTest {

    private static final String USER_ID = "PER024";

    private final AuthService authService = mock(AuthService.class);
    private final BusinessEventService businessEventService = mock(BusinessEventService.class);
    private final AuthRest controller = new AuthRest(authService, businessEventService);
    private final AuthResponseDTO user = AuthResponseDTO.builder().id(USER_ID).build();

    @Test
    @DisplayName("A successful login is published with the person id and keeps its response")
    void successfulLoginShouldBePublished() {
        when(authService.login(any())).thenReturn(Mono.just(user));
        when(businessEventService.publish(any())).thenReturn(Mono.empty());

        StepVerifier.create(controller.login(new LoginRequestDTO())).expectNext(user).verifyComplete();

        assertPublished("auth.login");
    }

    @Test
    @DisplayName("A successful registration is published with the person id and keeps its response")
    void successfulRegistrationShouldBePublished() {
        when(authService.register(any())).thenReturn(Mono.just(user));
        when(businessEventService.publish(any())).thenReturn(Mono.empty());

        StepVerifier.create(controller.register(new RegisterRequestDTO())).expectNext(user).verifyComplete();

        assertPublished("auth.register");
    }

    @Test
    @DisplayName("A rejected login is not published")
    void rejectedLoginShouldNotBePublished() {
        when(authService.login(any())).thenReturn(Mono.error(new ResponseStatusException(HttpStatus.UNAUTHORIZED)));

        StepVerifier.create(controller.login(new LoginRequestDTO())).verifyError(ResponseStatusException.class);

        verifyNoInteractions(businessEventService);
    }

    private void assertPublished(String eventType) {
        ArgumentCaptor<BusinessEventDTO> captor = ArgumentCaptor.forClass(BusinessEventDTO.class);
        verify(businessEventService).publish(captor.capture());
        assertEquals(eventType, captor.getValue().getEventType());
        assertEquals(USER_ID, captor.getValue().getUser());
    }
}
