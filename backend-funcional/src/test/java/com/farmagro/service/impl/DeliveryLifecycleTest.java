package com.farmagro.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.model.sql.Delivery;
import com.farmagro.model.sql.Sale;
import com.farmagro.repository.sql.DeliveryRepository;
import com.farmagro.repository.sql.GeographicLocationRepository;
import com.farmagro.repository.sql.SaleRepository;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DeliveryLifecycleTest {

    private static final Integer DELIVERY_ID = 5;
    private static final Integer OTHER_DELIVERY_ID = 6;
    private static final Integer SALE_ID = 7;

    private final DeliveryRepository deliveryRepository = mock(DeliveryRepository.class);
    private final SaleRepository saleRepository = mock(SaleRepository.class);

    private DeliveryServiceImpl service;

    @BeforeEach
    void setUp() {
        when(deliveryRepository.save(any(Delivery.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        service = new DeliveryServiceImpl(deliveryRepository, saleRepository, mock(GeographicLocationRepository.class));
    }

    @Test
    @DisplayName("Cancelling a delivery that does not exist is a 404")
    void shouldRejectCancelOfMissingDelivery() {
        when(deliveryRepository.findById(DELIVERY_ID)).thenReturn(Mono.empty());

        StepVerifier.create(service.cancel(DELIVERY_ID))
                .expectErrorSatisfies(error -> assertError(error, 404, "Entrega no encontrada con id: " + DELIVERY_ID))
                .verify();

        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Cancelling an already cancelled delivery is rejected and nothing is saved")
    void shouldRejectCancelOfCancelledDelivery() {
        givenStoredDelivery(AppConstants.STATUS_CANCELLED);

        StepVerifier.create(service.cancel(DELIVERY_ID))
                .expectErrorSatisfies(error -> assertError(error, 400, "El delivery ya se encuentra anulado"))
                .verify();

        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Cancelling a delivered delivery is rejected and nothing is saved")
    void shouldRejectCancelOfDeliveredDelivery() {
        givenStoredDelivery(AppConstants.STATUS_DELIVERED);

        StepVerifier.create(service.cancel(DELIVERY_ID))
                .expectErrorSatisfies(error -> assertError(error, 400, "No se puede cancelar una entrega ya completada"))
                .verify();

        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Cancelling a pending delivery saves it as CANCELLED with fresh timestamps and no restore date")
    void shouldCancelPendingDelivery() {
        LocalDateTime start = LocalDateTime.now();
        Delivery stored = givenStoredDelivery(AppConstants.STATUS_PENDING);
        stored.setRestoredAt(LocalDateTime.of(2020, 5, 1, 8, 0));

        StepVerifier.create(service.cancel(DELIVERY_ID))
                .assertNext(cancelled -> assertEquals(AppConstants.STATUS_CANCELLED, cancelled.getStatus()))
                .verifyComplete();

        ArgumentCaptor<Delivery> saved = ArgumentCaptor.forClass(Delivery.class);
        verify(deliveryRepository).save(saved.capture());
        Delivery delivery = saved.getValue();
        assertEquals(AppConstants.STATUS_CANCELLED, delivery.getStatus());
        assertNotNull(delivery.getDeletedAt());
        assertNotNull(delivery.getUpdatedAt());
        assertTrue(!delivery.getDeletedAt().isBefore(start), "deletedAt must be a fresh timestamp");
        assertTrue(!delivery.getUpdatedAt().isBefore(start), "updatedAt must be a fresh timestamp");
        assertNull(delivery.getRestoredAt());
    }

    @Test
    @DisplayName("Restoring a delivery that is not cancelled is rejected and nothing is saved")
    void shouldRejectRestoreOfActiveDelivery() {
        givenStoredDelivery(AppConstants.STATUS_PENDING);
        givenSale(AppConstants.STATUS_PENDING);
        givenSaleDeliveries();

        StepVerifier.create(service.restore(DELIVERY_ID))
                .expectErrorSatisfies(error -> assertError(error, 400, "Solo se puede restaurar un delivery anulado"))
                .verify();

        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Restoring a delivery whose sale no longer exists is rejected")
    void shouldRejectRestoreWhenSaleIsMissing() {
        givenStoredDelivery(AppConstants.STATUS_CANCELLED);
        when(saleRepository.findById(SALE_ID)).thenReturn(Mono.empty());
        givenSaleDeliveries();

        StepVerifier.create(service.restore(DELIVERY_ID))
                .expectErrorSatisfies(error -> assertError(error, 400,
                        "La venta con id " + SALE_ID + " no existe en SQL Server. "
                                + "Debe crear primero la venta antes de registrar la entrega."))
                .verify();

        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Restoring a delivery of a cancelled sale is rejected")
    void shouldRejectRestoreWhenSaleIsCancelled() {
        givenStoredDelivery(AppConstants.STATUS_CANCELLED);
        givenSale(AppConstants.STATUS_CANCELLED);
        givenSaleDeliveries();

        StepVerifier.create(service.restore(DELIVERY_ID))
                .expectErrorSatisfies(error -> assertError(error, 400,
                        "No se puede registrar una entrega para una venta cancelada"))
                .verify();

        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Restoring a delivery while another one of the same sale is active is rejected")
    void shouldRejectRestoreWhenAnotherDeliveryIsActive() {
        Delivery stored = givenStoredDelivery(AppConstants.STATUS_CANCELLED);
        givenSale(AppConstants.STATUS_PENDING);
        givenSaleDeliveries(stored, delivery(OTHER_DELIVERY_ID, AppConstants.STATUS_PENDING));

        StepVerifier.create(service.restore(DELIVERY_ID))
                .expectErrorSatisfies(error -> assertError(error, 400,
                        "La venta " + SALE_ID + " ya tiene una entrega activa"))
                .verify();

        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Restoring a valid cancelled delivery saves it as PENDING with fresh timestamps and no deletion date")
    void shouldRestoreCancelledDelivery() {
        LocalDateTime start = LocalDateTime.now();
        Delivery stored = givenStoredDelivery(AppConstants.STATUS_CANCELLED);
        stored.setDeletedAt(LocalDateTime.of(2020, 4, 1, 8, 0));
        givenSale(AppConstants.STATUS_PENDING);
        givenSaleDeliveries(stored, delivery(OTHER_DELIVERY_ID, AppConstants.STATUS_CANCELLED));

        StepVerifier.create(service.restore(DELIVERY_ID))
                .assertNext(restored -> assertEquals(AppConstants.STATUS_PENDING, restored.getStatus()))
                .verifyComplete();

        ArgumentCaptor<Delivery> saved = ArgumentCaptor.forClass(Delivery.class);
        verify(deliveryRepository).save(saved.capture());
        Delivery delivery = saved.getValue();
        assertEquals(AppConstants.STATUS_PENDING, delivery.getStatus());
        assertNotNull(delivery.getRestoredAt());
        assertNotNull(delivery.getUpdatedAt());
        assertTrue(!delivery.getRestoredAt().isBefore(start), "restoredAt must be a fresh timestamp");
        assertTrue(!delivery.getUpdatedAt().isBefore(start), "updatedAt must be a fresh timestamp");
        assertNull(delivery.getDeletedAt());
    }

    private void assertError(Throwable error, int expectedStatus, String expectedReason) {
        assertTrue(error instanceof ResponseStatusException, String.valueOf(error));
        ResponseStatusException exception = (ResponseStatusException) error;
        assertEquals(expectedStatus, exception.getStatusCode().value());
        assertEquals(expectedReason, exception.getReason());
    }

    private Delivery givenStoredDelivery(String status) {
        Delivery stored = delivery(DELIVERY_ID, status);
        when(deliveryRepository.findById(DELIVERY_ID)).thenReturn(Mono.just(stored));
        return stored;
    }

    private void givenSale(String status) {
        when(saleRepository.findById(SALE_ID)).thenReturn(Mono.just(Sale.builder().idSale(SALE_ID).status(status).build()));
    }

    private void givenSaleDeliveries(Delivery... deliveries) {
        when(deliveryRepository.findBySaleId(SALE_ID)).thenAnswer(call -> Flux.fromArray(deliveries));
    }

    private Delivery delivery(Integer id, String status) {
        return Delivery.builder().idDelivery(id).deliveryType("Delivery").reference("Pedido web")
                .deliveryAddress("Av. Los Olivos 123").geographicLocationId(150101)
                .scheduledDate(LocalDateTime.of(2030, 1, 15, 9, 0)).status(status).saleId(SALE_ID).build();
    }
}
