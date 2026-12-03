package com.farmagro.service.impl;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.SaleDTO;
import com.farmagro.model.sql.Sale;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Mono;

final class SaleStatusRules {

    private SaleStatusRules() {
    }

    static Mono<Void> validateSaleStatus(SaleDTO dto) {
        if (dto.getStatus() != null && AppConstants.STATUS_CANCELLED.equalsIgnoreCase(dto.getStatus())) {
            return badRequest("No se puede registrar una venta directamente con estado CANCELLED");
        }
        return Mono.empty();
    }

    static Mono<Void> validateSaleNotCancelled(Sale sale) {
        if (AppConstants.STATUS_CANCELLED.equals(sale.getStatus())) {
            return badRequest("No se puede editar una venta anulada");
        }
        return Mono.empty();
    }

    static Mono<Void> validateSaleNotPaid(Sale sale) {
        if (AppConstants.STATUS_PAID.equals(sale.getStatus())) {
            return badRequest("No se puede editar una venta que ya ha sido pagada");
        }
        return Mono.empty();
    }

    static Mono<Void> validateCanCancel(Sale sale) {
        if (AppConstants.STATUS_CANCELLED.equals(sale.getStatus())) {
            return badRequest("La venta ya se encuentra anulada");
        }
        return Mono.empty();
    }

    static Mono<Void> validateCanRestore(Sale sale) {
        if (!AppConstants.STATUS_CANCELLED.equals(sale.getStatus())) {
            return badRequest("Solo se puede restaurar una venta anulada");
        }
        return Mono.empty();
    }

    static Mono<Void> validateCanPay(Sale sale) {
        if (AppConstants.STATUS_PAID.equals(sale.getStatus())) {
            return badRequest("La venta ya se encuentra pagada");
        }
        if (AppConstants.STATUS_CANCELLED.equals(sale.getStatus())) {
            return badRequest("No se puede pagar una venta anulada");
        }
        return Mono.empty();
    }

    private static Mono<Void> badRequest(String message) {
        return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, message));
    }
}
