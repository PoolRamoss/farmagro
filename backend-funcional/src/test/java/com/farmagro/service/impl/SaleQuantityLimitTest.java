package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.SaleDetailDTO;
import com.farmagro.repository.ProductRepository;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class SaleQuantityLimitTest {

    private static final String PRODUCT_ID = "PRD910";
    private static final String PRESENTATION_ID = "PST910";
    private static final int ONE_UNIT = 1;
    private static final String LIMIT_MESSAGE = "La cantidad total solicitada excede el límite permitido";
    private static final String UNKNOWN_PRODUCT_MESSAGE =
            "El producto con ID " + PRODUCT_ID + " no existe en el catálogo de MongoDB";

    private final ProductRepository productRepository = mock(ProductRepository.class);
    private final SaleDetailValidator validator = new SaleDetailValidator(productRepository, new SaleBatchSelector());

    @Test
    @DisplayName("Lines of one presentation whose total passes the limit are rejected before any catalogue lookup")
    void totalAboveTheLimitShouldBeRejected() {
        StepVerifier.create(validator.validate(List.of(line(Integer.MAX_VALUE), line(ONE_UNIT))))
                .expectErrorSatisfies(error -> assertBadRequest(error, LIMIT_MESSAGE))
                .verify();
        verifyNoInteractions(productRepository);
    }

    @Test
    @DisplayName("A total exactly at the limit passes the quantity check and reaches the catalogue lookup")
    void totalAtTheLimitShouldPassTheQuantityCheck() {
        when(productRepository.findById(PRODUCT_ID)).thenReturn(Mono.empty());

        StepVerifier.create(validator.validate(List.of(line(Integer.MAX_VALUE - ONE_UNIT), line(ONE_UNIT))))
                .expectErrorSatisfies(error -> assertBadRequest(error, UNKNOWN_PRODUCT_MESSAGE))
                .verify();
    }

    private static void assertBadRequest(Throwable error, String reason) {
        ResponseStatusException status = assertInstanceOf(ResponseStatusException.class, error);
        assertEquals(HttpStatus.BAD_REQUEST, status.getStatusCode());
        assertEquals(reason, status.getReason());
    }

    private static SaleDetailDTO line(int quantity) {
        return SaleDetailDTO.builder().mongoIdProduct(PRODUCT_ID).mongoIdPresentation(PRESENTATION_ID)
                .quantity(quantity).unitPrice(BigDecimal.ONE).build();
    }
}
