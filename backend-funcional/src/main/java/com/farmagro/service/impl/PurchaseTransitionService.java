package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import com.farmagro.dto.PurchaseDTO;
import com.farmagro.model.sql.Purchase;
import com.farmagro.model.sql.PurchaseDetail;
import com.farmagro.repository.sql.PurchaseRepository;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
final class PurchaseTransitionService {

    private static final int STOCK_DECREASE = -1;
    private static final int STOCK_INCREASE = 1;
    private static final String RECEPTION_UNDO_FAILURE =
            "Failed to revert received stock after purchase update failure";
    private static final String CANCELLATION_UNDO_FAILURE =
            "Failed to restore purchase inventory after SQL update failure";

    private final PurchaseRepository purchaseRepository;
    private final PurchaseInventoryService purchaseInventoryService;
    private final PurchaseMapper purchaseMapper;
    private final PurchaseQueryService purchaseQueryService;

    // Units arrive on reception; Mongo and SQL share no transaction, so a SQL failure reverts them.
    Mono<Purchase> applyUpdate(Purchase purchase, PurchaseDTO dto) {
        if (dto.getStatus() == null || !PurchaseStatusRules.isReception(purchase.getStatus(), dto.getStatus())) {
            return saveUpdatedFields(purchase, dto);
        }
        return purchaseQueryService.loadPurchaseDetails(purchase)
                .flatMap(details -> purchaseInventoryService.adjustPurchaseDetailsWithRollback(details, STOCK_INCREASE)
                        .then(Mono.defer(() -> saveUpdatedFields(purchase, dto)
                                .onErrorResume(error -> undoStockChange(
                                        details, STOCK_DECREASE, RECEPTION_UNDO_FAILURE, error)))));
    }

    // Only a received (PAID) purchase added stock, so only its cancellation may take that stock back.
    Mono<Purchase> cancel(Purchase purchase, List<PurchaseDetail> details) {
        boolean stockReceived = PurchaseStatusRules.isReceived(purchase);
        Mono<Void> inventoryChange = stockReceived
                ? purchaseInventoryService.adjustPurchaseDetailsWithRollback(details, STOCK_DECREASE) : Mono.empty();
        return inventoryChange.then(Mono.defer(() -> saveCancelled(purchase, details, stockReceived)));
    }

    // Restored as PENDING because cancelling took its stock back; a new reception adds the units again.
    Mono<Purchase> restore(Purchase purchase) {
        LocalDateTime now = LocalDateTime.now();
        purchase.setStatus(AppConstants.STATUS_PENDING);
        purchase.setRestoredAt(now);
        purchase.setDeletedAt(null);
        purchase.setUpdatedAt(now);
        return purchaseRepository.save(purchase);
    }

    private Mono<Purchase> saveUpdatedFields(Purchase purchase, PurchaseDTO dto) {
        purchaseMapper.applyUpdateFields(purchase, dto);
        return purchaseRepository.save(purchase);
    }

    private Mono<Purchase> saveCancelled(Purchase purchase, List<PurchaseDetail> details, boolean stockReceived) {
        LocalDateTime now = LocalDateTime.now();
        purchase.setStatus(AppConstants.STATUS_CANCELLED);
        purchase.setDeletedAt(now);
        purchase.setRestoredAt(null);
        purchase.setUpdatedAt(now);
        return purchaseRepository.save(purchase)
                .onErrorResume(error -> stockReceived
                        ? undoStockChange(details, STOCK_INCREASE, CANCELLATION_UNDO_FAILURE, error)
                        : Mono.error(error));
    }

    // The SQL error is still reported; a failed undo is only logged so it does not hide that error.
    private Mono<Purchase> undoStockChange(List<PurchaseDetail> details, int direction, String undoFailure,
                                           Throwable sqlError) {
        return purchaseInventoryService.adjustPurchaseDetailsWithRollback(details, direction)
                .onErrorResume(undoError -> {
                    log.error(undoFailure, undoError);
                    return Mono.empty();
                })
                .then(Mono.error(sqlError));
    }
}
