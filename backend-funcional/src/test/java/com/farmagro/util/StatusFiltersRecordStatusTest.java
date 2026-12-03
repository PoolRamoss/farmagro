package com.farmagro.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import reactor.test.StepVerifier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StatusFiltersRecordStatusTest {

    private static final String ACTIVE_INPUT = " active ";
    private static final String INACTIVE_INPUT = "inactive";
    private static final String ALL_INPUT = "All";
    private static final String INVALID_INPUT = "DELETED";
    private static final String EMPTY_INPUT = "";
    private static final String MESSAGE_PREFIX = "Estado inválido: '";
    private static final String MESSAGE_SUFFIX = "'. Valores permitidos: ";

    @Test
    @DisplayName("A missing record status filter defaults to ALL")
    void missingStatusShouldDefaultToAll() {
        StepVerifier.create(StatusFilters.validateRecordStatus(null))
                .expectNext(RecordStatusFilter.ALL)
                .expectComplete()
                .verify();
    }

    @Test
    @DisplayName("Record status values are case insensitive and trimmed")
    void recordStatusShouldBeCaseInsensitiveAndTrimmed() {
        assertValid(ACTIVE_INPUT, RecordStatusFilter.ACTIVE);
        assertValid(INACTIVE_INPUT, RecordStatusFilter.INACTIVE);
        assertValid(ALL_INPUT, RecordStatusFilter.ALL);
    }

    @Test
    @DisplayName("An unknown record status answers 400 with the allowed values")
    void unknownStatusShouldAnswerBadRequest() {
        assertInvalid(INVALID_INPUT);
        assertInvalid(EMPTY_INPUT);
    }

    private void assertValid(String input, RecordStatusFilter expected) {
        StepVerifier.create(StatusFilters.validateRecordStatus(input))
                .expectNext(expected)
                .expectComplete()
                .verify();
    }

    private void assertInvalid(String input) {
        StepVerifier.create(StatusFilters.validateRecordStatus(input))
                .expectErrorSatisfies(error -> {
                    assertTrue(error instanceof ResponseStatusException);
                    ResponseStatusException exception = (ResponseStatusException) error;
                    assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
                    assertEquals(MESSAGE_PREFIX + input + MESSAGE_SUFFIX + StatusFilters.RECORD_STATUSES_MESSAGE,
                            exception.getReason());
                })
                .verify();
    }
}
