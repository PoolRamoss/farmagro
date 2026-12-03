package com.farmagro.service.impl;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.model.sql.Purchase;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Mono;

final class PurchaseStatusRules {

    private PurchaseStatusRules() {
    }

    static Mono<Void> validateInitialStatus(String status) {
        if (AppConstants.STATUS_CANCELLED.equals(status)) {
            return badRequest("Una compra se registra como PENDING (pedida) o PAID (recibida); "
                    + "para anularla use la operación de anulación");
        }
        return Mono.empty();
    }

    // Only PENDING -> PAID is allowed, so stock is added exactly once; delete and restore handle CANCELLED.
    static Mono<Void> validateTransition(Purchase purchase, String requestedStatus) {
        if (isCancelled(purchase)) {
            return badRequest("No se puede editar una compra anulada; restáurela primero");
        }
        String targetStatus = requestedStatus != null ? requestedStatus : purchase.getStatus();
        if (targetStatus.equals(purchase.getStatus()) || isReception(purchase.getStatus(), targetStatus)) {
            return Mono.empty();
        }
        if (AppConstants.STATUS_CANCELLED.equals(targetStatus)) {
            return badRequest("Use la operación de anulación para anular una compra");
        }
        return badRequest("Una compra recibida (PAID) no puede volver a PENDING");
    }

    static Mono<Void> validateCanCancel(Purchase purchase) {
        return isCancelled(purchase) ? badRequest("La compra ya se encuentra anulada") : Mono.empty();
    }

    static Mono<Void> validateCanRestore(Purchase purchase) {
        return isCancelled(purchase) ? Mono.empty() : badRequest("La compra no está anulada");
    }

    static boolean isReception(String currentStatus, String targetStatus) {
        return AppConstants.STATUS_PENDING.equals(currentStatus) && AppConstants.STATUS_PAID.equals(targetStatus);
    }

    static boolean isReceived(Purchase purchase) {
        return AppConstants.STATUS_PAID.equals(purchase.getStatus());
    }

    // Older rows may be logically deleted (deleted_at) without the CANCELLED status.
    private static boolean isCancelled(Purchase purchase) {
        return AppConstants.STATUS_CANCELLED.equals(purchase.getStatus()) || purchase.getDeletedAt() != null;
    }

    private static Mono<Void> badRequest(String message) {
        return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, message));
    }
}
