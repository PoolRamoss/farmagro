package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.repository.PersonRepository;
import com.farmagro.repository.sql.GeographicLocationRepository;
import com.farmagro.util.AppConstants;
import reactor.test.StepVerifier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;

class PersonDocumentFormatTest {

    private static final String RUC_FORMAT_MESSAGE =
            "El RUC debe tener 11 dígitos numéricos y comenzar con 10, 15, 17 o 20";

    private final PersonValidator validator =
            new PersonValidator(mock(PersonRepository.class), mock(GeographicLocationRepository.class));

    @ParameterizedTest
    @ValueSource(strings = {"10456789012", "15456789012", "17456789012", "20456789012"})
    @DisplayName("A RUC with an allowed prefix and eleven digits is accepted")
    void allowedRucShouldPass(String ruc) {
        StepVerifier.create(validator.validateDocumentFormat(AppConstants.DOCUMENT_TYPE_RUC, ruc)).verifyComplete();
    }

    @ParameterizedTest
    @ValueSource(strings = {"30456789012", "11456789012", "1045678901", "104567890123"})
    @DisplayName("Any other RUC is rejected with the message that lists the allowed prefixes")
    void otherRucShouldBeRejected(String ruc) {
        StepVerifier.create(validator.validateDocumentFormat(AppConstants.DOCUMENT_TYPE_RUC, ruc))
                .expectErrorSatisfies(error ->
                        assertEquals(RUC_FORMAT_MESSAGE, ((ResponseStatusException) error).getReason()))
                .verify();
    }
}
