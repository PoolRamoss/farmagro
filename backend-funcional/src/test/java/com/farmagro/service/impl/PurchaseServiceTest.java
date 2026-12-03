package com.farmagro.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.PurchaseDTO;
import com.farmagro.dto.PurchaseDetailDTO;
import com.farmagro.model.sql.Purchase;
import com.farmagro.model.sql.PurchaseDetail;
import com.farmagro.repository.sql.PurchaseDetailRepository;
import com.farmagro.repository.sql.PurchaseRepository;
import com.farmagro.service.PurchaseService;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PurchaseServiceTest {

    private static final int PURCHASE_ID = 7;
    private static final int UNKNOWN_PURCHASE_ID = 99;
    private static final int STOCK_INCREASE = 1;
    private static final int STOCK_DECREASE = -1;
    private static final int BAD_REQUEST = 400;
    private static final int NOT_FOUND = 404;
    private static final int PAGE = 2;
    private static final int PAGE_SIZE = 10;
    private static final int QUANTITY = 5;
    private static final String INVOICE = "F001-123";
    private static final String SUPPLIER_ID = "SUP001";
    private static final String USER_ID = "PER001";
    private static final String PRODUCT_ID = "PRD001";
    private static final String PRESENTATION_ID = "PST001";
    private static final String BATCH_ID = "LOT001";
    private static final String SQL_FAILURE = "sql down";
    private static final BigDecimal UNIT_PRICE = new BigDecimal("5.00");
    private static final BigDecimal SUBTOTAL = new BigDecimal("25.00");
    private static final BigDecimal IGV = new BigDecimal("4.50");
    private static final BigDecimal TOTAL = new BigDecimal("29.50");
    private static final LocalDateTime PURCHASE_DATE = LocalDateTime.of(2026, 11, 20, 10, 0);

    private final PurchaseRepository purchaseRepository = mock(PurchaseRepository.class);
    private final PurchaseDetailRepository detailRepository = mock(PurchaseDetailRepository.class);
    private final PurchaseInventoryService inventoryService = mock(PurchaseInventoryService.class);
    private final PurchaseDetailValidator detailValidator = mock(PurchaseDetailValidator.class);
    private final PurchasePartyValidator partyValidator = mock(PurchasePartyValidator.class);
    private final PurchaseFinancialValidator financialValidator = mock(PurchaseFinancialValidator.class);
    private final PurchaseBatchService batchService = mock(PurchaseBatchService.class);
    private final PurchaseService service = purchaseService();

    @BeforeEach
    void acceptValidRequests() {
        when(partyValidator.validate(any(), any())).thenReturn(Mono.empty());
        when(partyValidator.validateChanged(any(), any(), any())).thenReturn(Mono.empty());
        when(detailValidator.validate(any())).thenReturn(Mono.empty());
        when(detailValidator.requireDetails(any())).thenReturn(Mono.empty());
        when(financialValidator.validate(any())).thenReturn(Mono.empty());
        when(purchaseRepository.existsByInvoiceNumber(any())).thenReturn(Mono.just(false));
        when(purchaseRepository.existsByInvoiceNumberAndIdPurchaseNot(any(), any())).thenReturn(Mono.just(false));
        when(purchaseRepository.save(any())).thenAnswer(invocation -> Mono.just(withId(invocation.getArgument(0))));
        when(detailRepository.findByPurchasesIdPurchase(PURCHASE_ID)).thenReturn(Flux.just(storedDetail()));
        when(detailRepository.saveAll(anyIterable()))
                .thenAnswer(invocation -> Flux.fromIterable(invocation.<Iterable<PurchaseDetail>>getArgument(0)));
        when(batchService.createNewBatches(any())).thenReturn(Mono.just(List.of()));
        when(batchService.removeBatches(any())).thenReturn(Mono.empty());
        when(inventoryService.adjustForCreatedPurchase(any(), any())).thenReturn(Mono.empty());
        when(inventoryService.adjustPurchaseDetailsWithRollback(any(), anyInt())).thenReturn(Mono.empty());
    }

    @Test
    @DisplayName("Purchase lists come back page by page with their details")
    void findAllShouldPageWithDetails() {
        when(purchaseRepository.findAllPaged(PAGE * PAGE_SIZE, PAGE_SIZE))
                .thenReturn(Flux.just(purchase(AppConstants.STATUS_PENDING)));

        StepVerifier.create(service.findAll(PAGE, PAGE_SIZE))
                .assertNext(found -> assertEquals(List.of(requestDetail(QUANTITY)), withoutIds(found.getDetails())))
                .verifyComplete();
    }

    @Test
    @DisplayName("An unknown purchase answers 404 on every operation that looks it up")
    void unknownPurchaseShouldAnswerNotFound() {
        when(purchaseRepository.findById(UNKNOWN_PURCHASE_ID)).thenReturn(Mono.empty());
        String reason = "Compra no encontrada con id: " + UNKNOWN_PURCHASE_ID;

        expectError(service.findById(UNKNOWN_PURCHASE_ID), NOT_FOUND, reason);
        expectError(service.update(UNKNOWN_PURCHASE_ID, request(AppConstants.STATUS_PAID)), NOT_FOUND, reason);
        expectError(service.delete(UNKNOWN_PURCHASE_ID), NOT_FOUND, reason);
        expectError(service.restore(UNKNOWN_PURCHASE_ID), NOT_FOUND, reason);
    }

    @Test
    @DisplayName("A new purchase saves its header and details, adds its stock and answers with the details")
    void createShouldSaveDetailsAndStock() {
        PurchaseDTO request = request(AppConstants.STATUS_PAID);

        StepVerifier.create(service.create(request))
                .assertNext(created -> {
                    assertEquals(PURCHASE_ID, created.getIdPurchase());
                    assertEquals(AppConstants.STATUS_PAID, created.getStatus());
                    assertEquals(List.of(requestDetail(QUANTITY)), withoutIds(created.getDetails()));
                })
                .verifyComplete();
        verify(detailRepository).saveAll(List.of(storedDetailFor(PURCHASE_ID)));
        verify(inventoryService).adjustForCreatedPurchase(any(), eq(request.getDetails()));
    }

    @Test
    @DisplayName("A purchase cannot be registered as cancelled")
    void createShouldRejectCancelledStatus() {
        expectError(service.create(request(AppConstants.STATUS_CANCELLED)), BAD_REQUEST,
                "Una compra se registra como PENDING (pedida) o PAID (recibida); "
                        + "para anularla use la operación de anulación");
        verify(purchaseRepository, never()).save(any());
    }

    @Test
    @DisplayName("A repeated invoice number is rejected")
    void createShouldRejectRepeatedInvoice() {
        when(purchaseRepository.existsByInvoiceNumber(INVOICE)).thenReturn(Mono.just(true));

        expectError(service.create(request(AppConstants.STATUS_PENDING)), BAD_REQUEST,
                "Ya existe una compra con el comprobante " + INVOICE);
        verify(purchaseRepository, never()).save(any());
    }

    @Test
    @DisplayName("An expected delivery before the purchase date is rejected")
    void createShouldRejectDeliveryBeforePurchase() {
        PurchaseDTO request = request(AppConstants.STATUS_PENDING);
        request.setExpectedDeliveryDate(PURCHASE_DATE.minusDays(1));

        expectError(service.create(request), BAD_REQUEST,
                "La fecha de entrega prevista no puede ser anterior a la fecha de compra");
    }

    @Test
    @DisplayName("When SQL cannot save a new purchase, the batches it created are removed")
    void createShouldRemoveCreatedBatchesWhenSaveFails() {
        List<PurchaseBatchService.CreatedBatch> batches =
                List.of(new PurchaseBatchService.CreatedBatch(PRODUCT_ID, PRESENTATION_ID, BATCH_ID));
        when(batchService.createNewBatches(any())).thenReturn(Mono.just(batches));
        doReturn(Mono.error(new IllegalStateException(SQL_FAILURE))).when(purchaseRepository).save(any());

        StepVerifier.create(service.create(request(AppConstants.STATUS_PENDING)))
                .expectErrorMessage(SQL_FAILURE).verify();
        verify(batchService).removeBatches(batches);
    }

    @Test
    @DisplayName("Receiving a pending purchase adds its stock once and stores it as paid")
    void receptionShouldAddStock() {
        stored(AppConstants.STATUS_PENDING);

        StepVerifier.create(service.update(PURCHASE_ID, request(AppConstants.STATUS_PAID)))
                .assertNext(updated -> assertEquals(AppConstants.STATUS_PAID, updated.getStatus()))
                .verifyComplete();
        verify(inventoryService).adjustPurchaseDetailsWithRollback(List.of(storedDetail()), STOCK_INCREASE);
        verify(inventoryService, never()).adjustPurchaseDetailsWithRollback(any(), eq(STOCK_DECREASE));
    }

    @Test
    @DisplayName("An edit that keeps the status changes the header without touching the stock")
    void editShouldKeepStock() {
        stored(AppConstants.STATUS_PENDING);
        PurchaseDTO request = request(AppConstants.STATUS_PENDING);
        request.setNotes("Llega el lunes");

        StepVerifier.create(service.update(PURCHASE_ID, request))
                .assertNext(updated -> assertEquals("Llega el lunes", updated.getNotes()))
                .verifyComplete();
        verify(inventoryService, never()).adjustPurchaseDetailsWithRollback(any(), anyInt());
    }

    @Test
    @DisplayName("If SQL fails after a reception, the added stock is taken back")
    void receptionShouldTakeStockBackWhenSaveFails() {
        stored(AppConstants.STATUS_PENDING);
        doReturn(Mono.error(new IllegalStateException(SQL_FAILURE))).when(purchaseRepository).save(any());

        StepVerifier.create(service.update(PURCHASE_ID, request(AppConstants.STATUS_PAID)))
                .expectErrorMessage(SQL_FAILURE).verify();
        InOrder order = inOrder(inventoryService);
        order.verify(inventoryService).adjustPurchaseDetailsWithRollback(List.of(storedDetail()), STOCK_INCREASE);
        order.verify(inventoryService).adjustPurchaseDetailsWithRollback(List.of(storedDetail()), STOCK_DECREASE);
    }

    @Test
    @DisplayName("A received purchase cannot go back to pending")
    void updateShouldRejectGoingBackToPending() {
        stored(AppConstants.STATUS_PAID);

        expectError(service.update(PURCHASE_ID, request(AppConstants.STATUS_PENDING)), BAD_REQUEST,
                "Una compra recibida (PAID) no puede volver a PENDING");
    }

    @Test
    @DisplayName("An edit cannot cancel a purchase")
    void updateShouldRejectCancelling() {
        stored(AppConstants.STATUS_PENDING);

        expectError(service.update(PURCHASE_ID, request(AppConstants.STATUS_CANCELLED)), BAD_REQUEST,
                "Use la operación de anulación para anular una compra");
    }

    @Test
    @DisplayName("A cancelled purchase cannot be edited")
    void updateShouldRejectCancelledPurchase() {
        stored(AppConstants.STATUS_CANCELLED);

        expectError(service.update(PURCHASE_ID, request(AppConstants.STATUS_CANCELLED)), BAD_REQUEST,
                "No se puede editar una compra anulada; restáurela primero");
    }

    @Test
    @DisplayName("The details of a stored purchase cannot change")
    void updateShouldRejectChangedDetails() {
        stored(AppConstants.STATUS_PENDING);
        PurchaseDTO request = request(AppConstants.STATUS_PAID);
        request.setDetails(List.of(requestDetail(QUANTITY + 1)));

        expectError(service.update(PURCHASE_ID, request), BAD_REQUEST,
                "Los detalles de una compra existente no se pueden modificar; registre una compra nueva");
        verify(inventoryService, never()).adjustPurchaseDetailsWithRollback(any(), anyInt());
    }

    @Test
    @DisplayName("Cancelling a received purchase takes its stock back and marks it cancelled")
    void deleteShouldTakeBackReceivedStock() {
        stored(AppConstants.STATUS_PAID);

        StepVerifier.create(service.delete(PURCHASE_ID))
                .assertNext(cancelled -> {
                    assertEquals(AppConstants.STATUS_CANCELLED, cancelled.getStatus());
                    assertNotNull(cancelled.getDeletedAt());
                    assertNull(cancelled.getRestoredAt());
                })
                .verifyComplete();
        verify(inventoryService).adjustPurchaseDetailsWithRollback(List.of(storedDetail()), STOCK_DECREASE);
    }

    @Test
    @DisplayName("Cancelling a pending purchase leaves the stock untouched")
    void deleteShouldKeepStockOfPendingPurchase() {
        stored(AppConstants.STATUS_PENDING);

        StepVerifier.create(service.delete(PURCHASE_ID))
                .assertNext(cancelled -> assertEquals(AppConstants.STATUS_CANCELLED, cancelled.getStatus()))
                .verifyComplete();
        verify(inventoryService, never()).adjustPurchaseDetailsWithRollback(any(), anyInt());
    }

    @Test
    @DisplayName("If SQL fails while cancelling a received purchase, its stock is put back")
    void deleteShouldPutStockBackWhenSaveFails() {
        stored(AppConstants.STATUS_PAID);
        doReturn(Mono.error(new IllegalStateException(SQL_FAILURE))).when(purchaseRepository).save(any());

        StepVerifier.create(service.delete(PURCHASE_ID)).expectErrorMessage(SQL_FAILURE).verify();
        InOrder order = inOrder(inventoryService);
        order.verify(inventoryService).adjustPurchaseDetailsWithRollback(List.of(storedDetail()), STOCK_DECREASE);
        order.verify(inventoryService).adjustPurchaseDetailsWithRollback(List.of(storedDetail()), STOCK_INCREASE);
    }

    @Test
    @DisplayName("An already cancelled purchase cannot be cancelled again")
    void deleteShouldRejectCancelledPurchase() {
        stored(AppConstants.STATUS_CANCELLED);

        expectError(service.delete(PURCHASE_ID), BAD_REQUEST, "La compra ya se encuentra anulada");
        verify(purchaseRepository, never()).save(any());
    }

    @Test
    @DisplayName("Restoring a cancelled purchase brings it back as pending, and only cancelled ones can be restored")
    void restoreShouldReopenOnlyCancelledPurchases() {
        stored(AppConstants.STATUS_CANCELLED);

        StepVerifier.create(service.restore(PURCHASE_ID))
                .assertNext(restored -> {
                    assertEquals(AppConstants.STATUS_PENDING, restored.getStatus());
                    assertNotNull(restored.getRestoredAt());
                    assertNull(restored.getDeletedAt());
                })
                .verifyComplete();
        expectError(service.restore(PURCHASE_ID), BAD_REQUEST, "La compra no está anulada");
    }

    private PurchaseService purchaseService() {
        PurchaseMapper mapper = new PurchaseMapper();
        PurchaseQueryService queries = new PurchaseQueryService(purchaseRepository, detailRepository, mapper);
        return new PurchaseServiceImpl(queries,
                new PurchaseRequestValidator(purchaseRepository, detailRepository, partyValidator, detailValidator,
                        financialValidator),
                new PurchaseRegistration(purchaseRepository, detailRepository, mapper, batchService, inventoryService,
                        queries),
                new PurchaseTransitionService(purchaseRepository, inventoryService, mapper, queries));
    }

    private void expectError(Mono<?> operation, int status, String reason) {
        StepVerifier.create(operation)
                .expectErrorSatisfies(error -> {
                    ResponseStatusException statusError = assertInstanceOf(ResponseStatusException.class, error);
                    assertEquals(status, statusError.getStatusCode().value());
                    assertEquals(reason, statusError.getReason());
                })
                .verify();
    }

    private void stored(String status) {
        when(purchaseRepository.findById(PURCHASE_ID)).thenReturn(Mono.just(purchase(status)));
    }

    private Purchase purchase(String status) {
        return Purchase.builder().idPurchase(PURCHASE_ID).purchaseDate(PURCHASE_DATE).invoiceNumber(INVOICE)
                .subtotal(SUBTOTAL).igv(IGV).total(TOTAL).status(status)
                .mongoIdSupplier(SUPPLIER_ID).mongoIdUser(USER_ID)
                .deletedAt(AppConstants.STATUS_CANCELLED.equals(status) ? PURCHASE_DATE : null)
                .build();
    }

    private Purchase withId(Purchase purchase) {
        if (purchase.getIdPurchase() == null) {
            purchase.setIdPurchase(PURCHASE_ID);
        }
        return purchase;
    }

    private PurchaseDTO request(String status) {
        return PurchaseDTO.builder().purchaseDate(PURCHASE_DATE).invoiceNumber(INVOICE)
                .subtotal(SUBTOTAL).igv(IGV).total(TOTAL).status(status)
                .mongoIdSupplier(SUPPLIER_ID).mongoIdUser(USER_ID)
                .details(List.of(requestDetail(QUANTITY)))
                .build();
    }

    private PurchaseDetailDTO requestDetail(int quantity) {
        return PurchaseDetailDTO.builder().quantity(quantity).unitPrice(UNIT_PRICE)
                .subtotal(UNIT_PRICE.multiply(BigDecimal.valueOf(quantity)))
                .mongoIdProduct(PRODUCT_ID).mongoIdPresentation(PRESENTATION_ID).mongoIdBatch(BATCH_ID)
                .build();
    }

    private PurchaseDetail storedDetail() {
        PurchaseDetail detail = storedDetailFor(PURCHASE_ID);
        detail.setIdPurchaseDetails(PURCHASE_ID);
        return detail;
    }

    private PurchaseDetail storedDetailFor(Integer purchaseId) {
        return PurchaseDetail.builder().quantity(QUANTITY).unitPrice(UNIT_PRICE).subtotal(SUBTOTAL)
                .purchasesIdPurchase(purchaseId)
                .mongoIdProduct(PRODUCT_ID).mongoIdPresentation(PRESENTATION_ID).mongoIdBatch(BATCH_ID)
                .build();
    }

    private List<PurchaseDetailDTO> withoutIds(List<PurchaseDetailDTO> details) {
        return details.stream()
                .map(detail -> PurchaseDetailDTO.builder().quantity(detail.getQuantity())
                        .unitPrice(detail.getUnitPrice()).subtotal(detail.getSubtotal())
                        .mongoIdProduct(detail.getMongoIdProduct()).mongoIdPresentation(detail.getMongoIdPresentation())
                        .mongoIdBatch(detail.getMongoIdBatch()).build())
                .toList();
    }
}
