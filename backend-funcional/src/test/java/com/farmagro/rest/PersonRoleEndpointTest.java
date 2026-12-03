package com.farmagro.rest;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.reactive.server.MockServerConfigurer;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.adapter.WebHttpHandlerBuilder;
import com.farmagro.config.PageQueryConfig;
import com.farmagro.dto.PageQuery;
import com.farmagro.dto.PersonDTO;
import com.farmagro.service.PersonExportService;
import com.farmagro.service.PersonImportService;
import com.farmagro.service.PersonService;
import reactor.core.publisher.Flux;
import reactor.test.StepVerifier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

// Pins the current answers of the role endpoints before toStoredRole changes.
class PersonRoleEndpointTest {

    private static final String ROLE_PATH = "/api/v1/persons/role/";
    private static final String STATUS_SUFFIX = "/status";
    private static final String ACTIVE_PARAM = "active";
    private static final String CUSTOMER_CODE = "CLIENT";
    private static final String CUSTOMER_NAME_IN_LOWER_CASE = "customer";
    private static final String UNKNOWN_ROLE = "XYZ";
    private static final String NULL_ROLE_TEXT = "null";
    private static final String PERSON_ID = "PER001";
    private static final int DEFAULT_PAGE = 0;
    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int TWO_REQUESTS = 2;
    private static final int FIRST_HANDLER_POSITION = 0;
    private static final String INVALID_ROLE_PREFIX = "Rol inválido: '";
    private static final String INVALID_ROLE_SUFFIX =
            "'. Valores permitidos: ADMINISTRATOR, VENDOR, WAREHOUSE, DELIVERY, CUSTOMER";
    private static final String MISSING_PARAMETER_MESSAGE =
            "La solicitud tiene datos con formato o tipo incorrecto, o le falta un parámetro obligatorio";

    private final PersonService personService = mock(PersonService.class);
    private final PersonRest controller = new PersonRest(personService, mock(PersonImportService.class),
            mock(PersonExportService.class));
    private final WebTestClient client = WebTestClient.bindToController(controller)
            .argumentResolvers(new PageQueryConfig()::configureArgumentResolvers)
            .apply(new ApplicationErrorHandler())
            .build();

    // The application registers GlobalExceptionHandlerRest as a WebExceptionHandler, not as a controller advice.
    private static final class ApplicationErrorHandler implements MockServerConfigurer {

        @Override
        public void beforeServerCreated(WebHttpHandlerBuilder builder) {
            builder.exceptionHandlers(handlers ->
                    handlers.add(FIRST_HANDLER_POSITION, new GlobalExceptionHandlerRest()));
        }
    }

    @Test
    @DisplayName("A role given by its stored code or by its name in lower case reaches the service as the code")
    void knownRolesShouldReachTheServiceAsTheStoredCode() {
        when(personService.findByRole(anyString(), anyInt(), anyInt())).thenReturn(Flux.just(person()));

        client.get().uri(ROLE_PATH + CUSTOMER_CODE).exchange()
                .expectStatus().isOk()
                .expectBody().jsonPath("$[0].id").isEqualTo(PERSON_ID);
        client.get().uri(ROLE_PATH + CUSTOMER_NAME_IN_LOWER_CASE).exchange()
                .expectStatus().isOk();

        verify(personService, times(TWO_REQUESTS)).findByRole(CUSTOMER_CODE, DEFAULT_PAGE, DEFAULT_PAGE_SIZE);
    }

    @Test
    @DisplayName("A role filtered by status reaches the service as the stored code with the status")
    void knownRoleWithStatusShouldReachTheService() {
        when(personService.findByRoleAndStatus(anyString(), any(), anyInt(), anyInt())).thenReturn(Flux.empty());

        client.get()
                .uri(uriBuilder -> uriBuilder.path(ROLE_PATH + CUSTOMER_CODE + STATUS_SUFFIX)
                        .queryParam(ACTIVE_PARAM, Boolean.TRUE).build())
                .exchange()
                .expectStatus().isOk();

        verify(personService).findByRoleAndStatus(CUSTOMER_CODE, Boolean.TRUE, DEFAULT_PAGE, DEFAULT_PAGE_SIZE);
    }

    @Test
    @DisplayName("An unknown role answers 400 with the application's JSON error body on both role endpoints")
    void unknownRoleShouldAnswerBadRequest() {
        String rolePath = ROLE_PATH + UNKNOWN_ROLE;
        String statusPath = rolePath + STATUS_SUFFIX;

        assertInvalidRole(client.get().uri(rolePath).exchange(), rolePath);
        assertInvalidRole(client.get()
                .uri(uriBuilder -> uriBuilder.path(statusPath).queryParam(ACTIVE_PARAM, Boolean.TRUE).build())
                .exchange(), statusPath);

        verifyNoInteractions(personService);
    }

    @Test
    @DisplayName("The status endpoint without the active parameter answers the generic 400 before reading the role")
    void missingActiveShouldAnswerTheGenericBadRequest() {
        client.get().uri(ROLE_PATH + UNKNOWN_ROLE + STATUS_SUFFIX).exchange()
                .expectStatus().isEqualTo(HttpStatus.BAD_REQUEST)
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.message").isEqualTo(MISSING_PARAMETER_MESSAGE);

        verifyNoInteractions(personService);
    }

    @Test
    @DisplayName("A null role, today caught as a NullPointerException, ends in the same 400 on both role methods")
    void nullRoleShouldAnswerBadRequest() {
        PageQuery defaultPage = new PageQuery(DEFAULT_PAGE, DEFAULT_PAGE_SIZE);
        StepVerifier.create(controller.getByRole(null, defaultPage))
                .expectErrorSatisfies(this::assertNullRoleError)
                .verify();
        StepVerifier.create(controller.getByRoleAndStatus(null, Boolean.TRUE, defaultPage))
                .expectErrorSatisfies(this::assertNullRoleError)
                .verify();

        verifyNoInteractions(personService);
    }

    private void assertInvalidRole(WebTestClient.ResponseSpec response, String path) {
        response.expectStatus().isEqualTo(HttpStatus.BAD_REQUEST)
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.timestamp").exists()
                .jsonPath("$.status").isEqualTo(HttpStatus.BAD_REQUEST.value())
                .jsonPath("$.error").isEqualTo(HttpStatus.BAD_REQUEST.getReasonPhrase())
                .jsonPath("$.message").isEqualTo(INVALID_ROLE_PREFIX + UNKNOWN_ROLE + INVALID_ROLE_SUFFIX)
                .jsonPath("$.path").isEqualTo(path);
    }

    private void assertNullRoleError(Throwable error) {
        assertTrue(error instanceof ResponseStatusException, String.valueOf(error));
        ResponseStatusException exception = (ResponseStatusException) error;
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals(INVALID_ROLE_PREFIX + NULL_ROLE_TEXT + INVALID_ROLE_SUFFIX, exception.getReason());
    }

    private PersonDTO person() {
        return PersonDTO.builder().id(PERSON_ID).build();
    }
}
