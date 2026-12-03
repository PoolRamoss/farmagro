package com.farmagro.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.reactive.TransactionalOperator;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.model.sql.Sale;
import com.farmagro.model.sql.SaleDetail;
import com.farmagro.repository.PersonRepository;
import com.farmagro.repository.ProductRepository;
import com.farmagro.repository.sql.DeliveryRepository;
import com.farmagro.repository.sql.SaleDetailRepository;
import com.farmagro.repository.sql.SaleRepository;
import com.farmagro.service.DeliveryService;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SalePaymentTest {

    private static final Integer SALE_ID = 7;

    private final SaleRepository saleRepository = mock(SaleRepository.class);
    private final SaleDetailRepository saleDetailRepository = mock(SaleDetailRepository.class);

    private SaleServiceImpl service;

    @BeforeEach
    void setUp() {
        ProductRepository productRepository = mock(ProductRepository.class);
        when(saleRepository.save(any(Sale.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        when(saleDetailRepository.findBySaleId(SALE_ID)).thenAnswer(call -> Flux.just(storedDetail()));
        service = SaleServiceFixture.create(
                new SaleServiceFixture.Repositories(saleRepository, saleDetailRepository,
                        mock(PersonRepository.class), productRepository),
                new SaleDeliveryCoordinator(mock(DeliveryRepository.class), mock(DeliveryService.class)),
                mock(TransactionalOperator.class));
    }

    @Test
    @DisplayName("Paying a sale that does not exist is a 404")
    void shouldRejectPaymentOfMissingSale() {
        when(saleRepository.findById(SALE_ID)).thenReturn(Mono.empty());

        StepVerifier.create(service.pay(SALE_ID))
                .expectErrorSatisfies(error -> assertError(error, 404, "Venta no encontrada con id: " + SALE_ID))
                .verify();

        verify(saleRepository, never()).save(any(Sale.class));
    }

    @Test
    @DisplayName("Paying a sale that is already paid is rejected and nothing is saved")
    void shouldRejectPaymentOfPaidSale() {
        givenStoredSale(AppConstants.STATUS_PAID);

        StepVerifier.create(service.pay(SALE_ID))
                .expectErrorSatisfies(error -> assertError(error, 400, "La venta ya se encuentra pagada"))
                .verify();

        verify(saleRepository, never()).save(any(Sale.class));
    }

    @Test
    @DisplayName("Paying a cancelled sale is rejected and nothing is saved")
    void shouldRejectPaymentOfCancelledSale() {
        givenStoredSale(AppConstants.STATUS_CANCELLED);

        StepVerifier.create(service.pay(SALE_ID))
                .expectErrorSatisfies(error -> assertError(error, 400, "No se puede pagar una venta anulada"))
                .verify();

        verify(saleRepository, never()).save(any(Sale.class));
    }

    @Test
    @DisplayName("Paying a pending sale saves it as PAID with an update timestamp and returns it with its details")
    void shouldPayPendingSale() {
        LocalDateTime start = LocalDateTime.now();
        givenStoredSale(AppConstants.STATUS_PENDING);

        StepVerifier.create(service.pay(SALE_ID))
                .assertNext(paid -> {
                    assertEquals(SALE_ID, paid.getIdSale());
                    assertEquals(AppConstants.STATUS_PAID, paid.getStatus());
                    assertNotNull(paid.getUpdatedAt());
                    assertEquals(1, paid.getDetails().size());
                    assertEquals(1, paid.getDetails().get(0).getIdSaleDetail());
                    assertEquals(2, paid.getDetails().get(0).getQuantity());
                    assertEquals(0, new BigDecimal("20.00").compareTo(paid.getDetails().get(0).getSubtotal()));
                })
                .verifyComplete();

        ArgumentCaptor<Sale> saved = ArgumentCaptor.forClass(Sale.class);
        verify(saleRepository).save(saved.capture());
        assertEquals(AppConstants.STATUS_PAID, saved.getValue().getStatus());
        assertNotNull(saved.getValue().getUpdatedAt());
        assertTrue(!saved.getValue().getUpdatedAt().isBefore(start), "updatedAt must be a fresh timestamp");
    }

    private void assertError(Throwable error, int expectedStatus, String expectedReason) {
        assertTrue(error instanceof ResponseStatusException, String.valueOf(error));
        ResponseStatusException exception = (ResponseStatusException) error;
        assertEquals(expectedStatus, exception.getStatusCode().value());
        assertEquals(expectedReason, exception.getReason());
    }

    private void givenStoredSale(String status) {
        Sale sale = Sale.builder().idSale(SALE_ID).status(status).invoiceNumber("B001-0001")
                .voucherType(AppConstants.VOUCHER_RECEIPT).subtotal(new BigDecimal("20.00"))
                .total(new BigDecimal("23.60")).build();
        when(saleRepository.findById(SALE_ID)).thenReturn(Mono.just(sale));
    }

    private SaleDetail storedDetail() {
        return SaleDetail.builder().idSaleDetail(1).quantity(2).unitPrice(new BigDecimal("10.00"))
                .itemDiscount(BigDecimal.ZERO).saleId(SALE_ID).mongoIdProduct("PRD900")
                .mongoIdPresentation("PST900").mongoIdBatch("LOT901").build();
    }
}
