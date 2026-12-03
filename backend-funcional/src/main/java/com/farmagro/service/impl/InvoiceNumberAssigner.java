package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.repository.sql.SaleRepository;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Mono;

@Component
@RequiredArgsConstructor
final class InvoiceNumberAssigner {

    private static final String NUMBER_FORMAT = "%s-%04d";
    private static final String SERIES_SEPARATOR = "-";
    private static final String LIKE_SUFFIX = "-%";

    private final SaleRepository saleRepository;

    String seriesFor(String voucherType) {
        return AppConstants.VOUCHER_INVOICE.equals(voucherType) ? AppConstants.INVOICE_SERIES : AppConstants.RECEIPT_SERIES;
    }

    boolean needsNumber(String invoiceNumber) {
        return invoiceNumber == null || invoiceNumber.isBlank();
    }

    Mono<Void> validateUnique(String invoiceNumber, Integer excludeId) {
        Mono<Boolean> recordExists = (excludeId == null)
                ? saleRepository.existsByInvoiceNumber(invoiceNumber)
                : saleRepository.existsByInvoiceNumberAndIdSaleNot(invoiceNumber, excludeId);

        return recordExists.flatMap(exists -> exists
                ? Mono.error(new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Ya existe una venta con el comprobante " + invoiceNumber))
                : Mono.empty());
    }

    Mono<String> nextNumber(String voucherType) {
        String series = seriesFor(voucherType);
        return saleRepository.findMaxCorrelative(series + LIKE_SUFFIX)
                .defaultIfEmpty(0)
                .map(highest -> NUMBER_FORMAT.formatted(series, highest + 1));
    }

    Mono<Void> validateSeries(String invoiceNumber, String voucherType) {
        String series = seriesFor(voucherType);
        if (invoiceNumber.toUpperCase().startsWith(series + SERIES_SEPARATOR)) {
            return Mono.empty();
        }
        return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "El comprobante " + invoiceNumber + " debe usar la serie " + series + " ("
                        + (AppConstants.VOUCHER_INVOICE.equals(voucherType) ? "factura" : "boleta") + ")"));
    }
}
