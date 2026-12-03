package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.ProductDTO;
import com.farmagro.model.Person;
import com.farmagro.repository.PersonRepository;
import com.farmagro.repository.SupplierRepository;
import reactor.core.publisher.Flux;
import reactor.test.StepVerifier;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class IdLimitMessagesTest {

    @Test
    @DisplayName("Exhausted ID sequence answers 409 with the maximum ID length in the message")
    void exhaustedSequenceShouldReportMaximumIdLength() {
        PersonRepository repository = mock(PersonRepository.class);
        when(repository.findAll()).thenReturn(Flux.just(Person.builder().id("PER9999999").build()));

        StepVerifier.create(new PersonIdGenerator(repository).insertNew(null, id -> Person.builder().id(id).build()))
                .expectErrorSatisfies(error -> {
                    ResponseStatusException exception = (ResponseStatusException) error;
                    assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
                    assertEquals("No quedan ids de persona disponibles (máximo 10 caracteres)", exception.getReason());
                })
                .verify();
        verify(repository, never()).insert(any(Person.class));
    }

    @Test
    @DisplayName("Invalid presentation ID answers 400 with the prefix and the digit range in the message")
    void invalidPresentationIdShouldReportPrefixAndDigitRange() {
        ProductPresentationValidator validator = new ProductPresentationValidator(mock(SupplierRepository.class));
        ProductDTO dto = ProductDTO.builder()
                .presentations(List.of(Map.of(CatalogFields.ID, "PST12")))
                .build();

        StepVerifier.create(validator.validate(dto))
                .expectErrorSatisfies(error -> {
                    ResponseStatusException exception = (ResponseStatusException) error;
                    assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
                    assertEquals("El ID de presentación debe usar el formato PST seguido de 3 a 7 dígitos",
                            exception.getReason());
                })
                .verify();
    }
}
