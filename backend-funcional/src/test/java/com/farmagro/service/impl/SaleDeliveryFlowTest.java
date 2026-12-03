package com.farmagro.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.transaction.reactive.TransactionalOperator;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.DeliveryDTO;
import com.farmagro.dto.SaleDTO;
import com.farmagro.dto.SaleDeliveryDTO;
import com.farmagro.dto.SaleDetailDTO;
import com.farmagro.model.Person;
import com.farmagro.model.Product;
import com.farmagro.model.sql.Delivery;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SaleDeliveryFlowTest {

    private static final Integer SALE_ID = 100;
    private static final Integer GEOGRAPHIC_LOCATION_ID = 150101;
    private static final String CUSTOMER_ID = "PER006";
    private static final String SELLER_ID = "PER002";
    private static final String PRODUCT_ID = "PRD900";
    private static final String PRESENTATION_ID = "PST900";
    private static final String BATCH_ID = "LOT901";
    private static final LocalTime DEFAULT_DELIVERY_TIME = LocalTime.of(9, 0);

    private final SaleRepository saleRepository = mock(SaleRepository.class);
    private final SaleDetailRepository saleDetailRepository = mock(SaleDetailRepository.class);
    private final DeliveryRepository deliveryRepository = mock(DeliveryRepository.class);
    private final PersonRepository personRepository = mock(PersonRepository.class);
    private final ProductRepository productRepository = mock(ProductRepository.class);
    private final DeliveryService deliveryService = mock(DeliveryService.class);
    private final TransactionalOperator transactionalOperator = mock(TransactionalOperator.class);

    private SaleServiceImpl service;

    @BeforeEach
    @SuppressWarnings({"unchecked", "rawtypes"})
    void setUp() {
        when(transactionalOperator.transactional(any(Mono.class))).thenAnswer(call -> call.getArgument(0));
        when(personRepository.findById(CUSTOMER_ID)).thenReturn(Mono.just(person(CUSTOMER_ID, "CLIENT")));
        when(personRepository.findById(SELLER_ID)).thenReturn(Mono.just(person(SELLER_ID, "VEND")));
        when(productRepository.findById(PRODUCT_ID)).thenAnswer(call -> Mono.just(product()));
        when(productRepository.save(any(Product.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        when(saleRepository.findMaxCorrelative("B001-%")).thenReturn(Mono.just(0));
        when(saleRepository.save(any(Sale.class))).thenAnswer(call -> {
            Sale sale = call.getArgument(0);
            if (sale.getIdSale() == null) {
                sale.setIdSale(SALE_ID);
            }
            return Mono.just(sale);
        });
        when(saleDetailRepository.save(any(SaleDetail.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        when(deliveryRepository.save(any(Delivery.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        when(deliveryService.create(any(DeliveryDTO.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        service = SaleServiceFixture.create(
                new SaleServiceFixture.Repositories(saleRepository, saleDetailRepository, personRepository,
                        productRepository),
                new SaleDeliveryCoordinator(deliveryRepository, deliveryService), transactionalOperator);
    }

    @Test
    @DisplayName("Home delivery without an address (null) is rejected, no delivery is created and stock is not adjusted")
    void shouldRejectHomeDeliveryWithNullAddress() {
        SaleDeliveryDTO requested = deliveryRequest("Delivery", null, null, null);

        StepVerifier.create(service.create(saleDto(requested)))
                .expectErrorSatisfies(error -> assertBadRequest(error,
                        "La entrega a domicilio requiere la dirección de entrega"))
                .verify();

        verify(deliveryService, never()).create(any(DeliveryDTO.class));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    @DisplayName("Home delivery with a blank address is rejected, no delivery is created and stock is not adjusted")
    void shouldRejectHomeDeliveryWithBlankAddress() {
        SaleDeliveryDTO requested = deliveryRequest("Delivery", "   ", null, null);

        StepVerifier.create(service.create(saleDto(requested)))
                .expectErrorSatisfies(error -> assertBadRequest(error,
                        "La entrega a domicilio requiere la dirección de entrega"))
                .verify();

        verify(deliveryService, never()).create(any(DeliveryDTO.class));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    @DisplayName("Home delivery without date or reference is scheduled two days ahead at 09:00 as a web order")
    void shouldCreateHomeDeliveryWithDefaults() {
        SaleDeliveryDTO requested = deliveryRequest("Delivery", "  Av. Los Olivos 123  ", null, null);
        LocalDate before = LocalDate.now(AppConstants.BUSINESS_ZONE);

        StepVerifier.create(service.create(saleDto(requested)))
                .assertNext(created -> assertEquals(SALE_ID, created.getIdSale()))
                .verifyComplete();

        LocalDate after = LocalDate.now(AppConstants.BUSINESS_ZONE);
        DeliveryDTO delivery = capturedDelivery();
        assertScheduledAtDefaultTime(delivery.getScheduledDate(), 2, before, after);
        assertEquals("Pedido web", delivery.getReference());
        assertEquals("Av. Los Olivos 123", delivery.getDeliveryAddress());
        assertEquals(AppConstants.STATUS_PENDING, delivery.getStatus());
        assertEquals(SALE_ID, delivery.getSaleId());
        assertEquals("Delivery", delivery.getDeliveryType());
        assertEquals(GEOGRAPHIC_LOCATION_ID, delivery.getGeographicLocationId());
    }

    @Test
    @DisplayName("Store pickup without date or reference is scheduled one day ahead at 09:00 and drops the address")
    void shouldCreatePickupWithDefaults() {
        SaleDeliveryDTO requested = deliveryRequest("Pickup", "Counter 1", null, null);
        LocalDate before = LocalDate.now(AppConstants.BUSINESS_ZONE);

        StepVerifier.create(service.create(saleDto(requested)))
                .assertNext(created -> assertEquals(SALE_ID, created.getIdSale()))
                .verifyComplete();

        LocalDate after = LocalDate.now(AppConstants.BUSINESS_ZONE);
        DeliveryDTO delivery = capturedDelivery();
        assertScheduledAtDefaultTime(delivery.getScheduledDate(), 1, before, after);
        assertEquals("Recojo en tienda", delivery.getReference());
        assertNull(delivery.getDeliveryAddress());
        assertEquals("Pickup", delivery.getDeliveryType());
        assertEquals(AppConstants.STATUS_PENDING, delivery.getStatus());
        assertEquals(SALE_ID, delivery.getSaleId());
    }

    @Test
    @DisplayName("An explicit date is kept and an explicit reference is trimmed")
    void shouldKeepExplicitDateAndTrimReference() {
        LocalDateTime scheduled = LocalDateTime.of(2030, 1, 15, 14, 30);
        SaleDeliveryDTO requested = deliveryRequest("Delivery", "Av. Los Olivos 123", "  Entrega urgente  ", scheduled);

        StepVerifier.create(service.create(saleDto(requested)))
                .assertNext(created -> assertEquals(SALE_ID, created.getIdSale()))
                .verifyComplete();

        DeliveryDTO delivery = capturedDelivery();
        assertEquals(scheduled, delivery.getScheduledDate());
        assertEquals("Entrega urgente", delivery.getReference());
    }

    @Test
    @DisplayName("A sale without a requested delivery is created and no delivery is registered")
    void shouldCreateSaleWithoutDelivery() {
        StepVerifier.create(service.create(saleDto(null)))
                .assertNext(created -> {
                    assertEquals(SALE_ID, created.getIdSale());
                    assertEquals(AppConstants.STATUS_PENDING, created.getStatus());
                    assertEquals(1, created.getDetails().size());
                })
                .verifyComplete();

        verify(deliveryService, never()).create(any(DeliveryDTO.class));
    }

    @Test
    @DisplayName("Create with delivery saves the sale, then the details, then the delivery and adjusts stock last")
    void shouldCreateInExpectedOrder() {
        SaleDeliveryDTO requested = deliveryRequest("Delivery", "Av. Los Olivos 123", null, null);

        StepVerifier.create(service.create(saleDto(requested)))
                .assertNext(created -> assertEquals(SALE_ID, created.getIdSale()))
                .verifyComplete();

        InOrder order = inOrder(saleRepository, saleDetailRepository, deliveryService, productRepository);
        order.verify(saleRepository).save(any(Sale.class));
        order.verify(saleDetailRepository).save(any(SaleDetail.class));
        order.verify(deliveryService).create(any(DeliveryDTO.class));
        order.verify(productRepository).save(any(Product.class));
    }

    @Test
    @DisplayName("A sale with a delivered delivery cannot be cancelled and nothing is saved or restocked")
    void shouldRejectCancelWhenDelivered() {
        givenStoredSale(AppConstants.STATUS_PENDING,
                delivery(1, AppConstants.STATUS_DELIVERED), delivery(2, AppConstants.STATUS_PENDING));

        StepVerifier.create(service.cancel(SALE_ID))
                .expectErrorSatisfies(error -> assertBadRequest(error,
                        "No se puede anular una venta que ya fue entregada"))
                .verify();

        verify(saleRepository, never()).save(any(Sale.class));
        verify(deliveryRepository, never()).save(any(Delivery.class));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    @DisplayName("Cancel closes the open deliveries after saving the cancelled sale and leaves the cancelled one alone")
    void shouldCancelOpenDeliveriesAfterTheSale() {
        LocalDateTime start = LocalDateTime.now();
        LocalDateTime previousRestore = LocalDateTime.of(2020, 5, 1, 8, 0);
        LocalDateTime previousCancellation = LocalDateTime.of(2020, 4, 1, 8, 0);
        Delivery pending = delivery(1, AppConstants.STATUS_PENDING);
        pending.setRestoredAt(previousRestore);
        Delivery onTheWay = delivery(2, AppConstants.STATUS_ON_THE_WAY);
        Delivery alreadyCancelled = delivery(3, AppConstants.STATUS_CANCELLED);
        alreadyCancelled.setDeletedAt(previousCancellation);
        givenStoredSale(AppConstants.STATUS_PENDING, pending, onTheWay, alreadyCancelled);

        StepVerifier.create(service.cancel(SALE_ID))
                .assertNext(cancelled -> assertEquals(AppConstants.STATUS_CANCELLED, cancelled.getStatus()))
                .verifyComplete();

        ArgumentCaptor<Delivery> saved = ArgumentCaptor.forClass(Delivery.class);
        verify(deliveryRepository, times(2)).save(saved.capture());
        assertEquals(List.of(1, 2), saved.getAllValues().stream().map(Delivery::getIdDelivery).toList());
        saved.getAllValues().forEach(delivery -> assertFreshlyCancelled(delivery, start));
        verify(deliveryRepository, never()).save(same(alreadyCancelled));
        assertEquals(previousCancellation, alreadyCancelled.getDeletedAt());
        InOrder order = inOrder(saleRepository, deliveryRepository);
        order.verify(saleRepository).save(any(Sale.class));
        order.verify(deliveryRepository, times(2)).save(any(Delivery.class));
    }

    @Test
    @DisplayName("Cancelling a sale that is already cancelled is rejected")
    void shouldRejectCancelOfCancelledSale() {
        givenStoredSale(AppConstants.STATUS_CANCELLED);

        StepVerifier.create(service.cancel(SALE_ID))
                .expectErrorSatisfies(error -> assertBadRequest(error, "La venta ya se encuentra anulada"))
                .verify();

        verify(saleRepository, never()).save(any(Sale.class));
        verify(deliveryRepository, never()).save(any(Delivery.class));
    }

    private DeliveryDTO capturedDelivery() {
        ArgumentCaptor<DeliveryDTO> captor = ArgumentCaptor.forClass(DeliveryDTO.class);
        verify(deliveryService).create(captor.capture());
        return captor.getValue();
    }

    private void assertScheduledAtDefaultTime(LocalDateTime actual, int leadDays, LocalDate before, LocalDate after) {
        LocalDateTime expectedBefore = before.plusDays(leadDays).atTime(DEFAULT_DELIVERY_TIME);
        LocalDateTime expectedAfter = after.plusDays(leadDays).atTime(DEFAULT_DELIVERY_TIME);
        assertTrue(expectedBefore.equals(actual) || expectedAfter.equals(actual),
                "unexpected scheduled date: " + actual);
    }

    private void assertFreshlyCancelled(Delivery delivery, LocalDateTime start) {
        assertEquals(AppConstants.STATUS_CANCELLED, delivery.getStatus());
        assertNotNull(delivery.getDeletedAt());
        assertNotNull(delivery.getUpdatedAt());
        assertTrue(!delivery.getDeletedAt().isBefore(start), "deletedAt must be a fresh timestamp");
        assertTrue(!delivery.getUpdatedAt().isBefore(start), "updatedAt must be a fresh timestamp");
        assertNull(delivery.getRestoredAt());
    }

    private void assertBadRequest(Throwable error, String expectedReason) {
        assertTrue(error instanceof ResponseStatusException, String.valueOf(error));
        ResponseStatusException exception = (ResponseStatusException) error;
        assertEquals(400, exception.getStatusCode().value());
        assertEquals(expectedReason, exception.getReason());
    }

    private void givenStoredSale(String status, Delivery... deliveries) {
        Sale sale = Sale.builder().idSale(SALE_ID).status(status).invoiceNumber("B001-0001")
                .voucherType(AppConstants.VOUCHER_RECEIPT).subtotal(new BigDecimal("20.00"))
                .total(new BigDecimal("23.60")).mongoIdCustomer(CUSTOMER_ID).mongoIdUser(SELLER_ID).build();
        when(saleRepository.findById(SALE_ID)).thenReturn(Mono.just(sale));
        when(saleDetailRepository.findBySaleId(SALE_ID)).thenAnswer(call -> Flux.just(storedDetail()));
        when(deliveryRepository.findBySaleId(SALE_ID)).thenAnswer(call -> Flux.fromArray(deliveries));
    }

    private SaleDetail storedDetail() {
        return SaleDetail.builder().idSaleDetail(1).quantity(2).unitPrice(new BigDecimal("10.00"))
                .itemDiscount(BigDecimal.ZERO).saleId(SALE_ID).mongoIdProduct(PRODUCT_ID)
                .mongoIdPresentation(PRESENTATION_ID).mongoIdBatch(BATCH_ID).build();
    }

    private Delivery delivery(int id, String status) {
        return Delivery.builder().idDelivery(id).deliveryType("Delivery").reference("Pedido web")
                .deliveryAddress("Av. Los Olivos 123").geographicLocationId(GEOGRAPHIC_LOCATION_ID)
                .scheduledDate(LocalDateTime.of(2030, 1, 15, 9, 0)).status(status).saleId(SALE_ID).build();
    }

    private SaleDeliveryDTO deliveryRequest(String type, String address, String reference, LocalDateTime scheduled) {
        return SaleDeliveryDTO.builder().deliveryType(type).deliveryAddress(address).reference(reference)
                .geographicLocationId(GEOGRAPHIC_LOCATION_ID).scheduledDate(scheduled).build();
    }

    private SaleDTO saleDto(SaleDeliveryDTO delivery) {
        SaleDetailDTO line = SaleDetailDTO.builder().quantity(2).unitPrice(new BigDecimal("10.00"))
                .mongoIdProduct(PRODUCT_ID).mongoIdPresentation(PRESENTATION_ID).mongoIdBatch(BATCH_ID).build();
        return SaleDTO.builder().paymentMethod("Cash").subtotal(new BigDecimal("20.00"))
                .igv(new BigDecimal("3.60")).total(new BigDecimal("23.60")).salesChannel("Web")
                .mongoIdCustomer(CUSTOMER_ID).mongoIdUser(SELLER_ID)
                .details(new ArrayList<>(List.of(line))).delivery(delivery).build();
    }

    private Person person(String id, String role) {
        return Person.builder().id(id).role(role).status(true).documentType("DNI")
                .firstNames("Test").lastNames("Person").build();
    }

    private Product product() {
        Map<String, Object> batch = new HashMap<>();
        batch.put(CatalogFields.ID, BATCH_ID);
        batch.put(CatalogFields.EXPIRATION_DATE, LocalDate.now().plusYears(1));
        batch.put(CatalogFields.BATCH_STOCK, 10);
        batch.put(CatalogFields.STATUS, true);
        Map<String, Object> presentation = new HashMap<>();
        presentation.put(CatalogFields.ID, PRESENTATION_ID);
        presentation.put(CatalogFields.STATUS, true);
        presentation.put(CatalogFields.SALE_PRICE, 10.0);
        presentation.put(CatalogFields.CURRENT_STOCK, 10);
        presentation.put(CatalogFields.BATCHES, List.of(batch));
        return Product.builder().id(PRODUCT_ID).name("Test fertilizer").status(true)
                .presentations(List.of(presentation)).build();
    }
}
