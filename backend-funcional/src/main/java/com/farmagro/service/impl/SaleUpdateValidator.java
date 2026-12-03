package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.SaleDTO;
import com.farmagro.dto.SaleDetailDTO;
import com.farmagro.model.sql.Sale;
import com.farmagro.model.sql.SaleDetail;
import com.farmagro.repository.sql.SaleDetailRepository;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;

@Component
@RequiredArgsConstructor
final class SaleUpdateValidator {

    private final SaleDetailRepository saleDetailRepository;
    private final SaleFinancialValidator saleFinancialValidator;
    private final SalePartyValidator salePartyValidator;
    private final InvoiceNumberAssigner invoiceNumberAssigner;

    Mono<Sale> validate(Sale entity, SaleDTO dto, Integer saleId) {
        return SaleStatusRules.validateSaleNotCancelled(entity)
                .then(SaleStatusRules.validateSaleNotPaid(entity))
                .then(validateDetailsIfProvided(dto))
                .then(Mono.defer(() -> validateUnchangedSaleDetails(dto, saleId)))
                .then(Mono.fromRunnable(() -> keepStoredInvoiceNumber(entity, dto)))
                .then(Mono.defer(() -> invoiceNumberAssigner.validateUnique(dto.getInvoiceNumber(), saleId)))
                .then(Mono.defer(() -> salePartyValidator.validateChangedParties(entity, dto)))
                .flatMap(customer -> {
                    String voucherType =
                            salePartyValidator.determineAndValidateVoucherType(customer, dto.getVoucherType());
                    dto.setVoucherType(voucherType);
                    return invoiceNumberAssigner.validateSeries(dto.getInvoiceNumber(), voucherType).thenReturn(entity);
                });
    }

    // The voucher number is fixed once issued; an update that omits it keeps the stored one.
    private void keepStoredInvoiceNumber(Sale entity, SaleDTO dto) {
        if (invoiceNumberAssigner.needsNumber(dto.getInvoiceNumber())) {
            dto.setInvoiceNumber(entity.getInvoiceNumber());
        }
    }

    private Mono<Void> validateDetailsIfProvided(SaleDTO dto) {
        if (dto.getDetails() == null || dto.getDetails().isEmpty()) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La venta debe incluir al menos un detalle de producto"));
        }
        return saleFinancialValidator.validate(dto);
    }

    private Mono<Void> validateUnchangedSaleDetails(SaleDTO dto, Integer saleId) {
        return DetailSignatureSupport.validateUnchanged(
                saleDetailRepository.findBySaleId(saleId),
                dto.getDetails().stream().map(this::saleDetailKey).toList(),
                this::saleDetailKey,
                "Los detalles de una venta existente no se pueden modificar; registre una venta nueva");
    }

    private String saleDetailKey(SaleDetail detail) {
        return DetailSignatureSupport.compose(new DetailSignatureSupport.DetailSignature(catalogItemRef(detail),
                detail.getQuantity(), detail.getUnitPrice(), detail.getItemDiscount()));
    }

    private String saleDetailKey(SaleDetailDTO detail) {
        BigDecimal itemDiscount = detail.getItemDiscount() == null ? BigDecimal.ZERO : detail.getItemDiscount();
        return DetailSignatureSupport.compose(new DetailSignatureSupport.DetailSignature(catalogItemRef(detail),
                detail.getQuantity(), detail.getUnitPrice(), itemDiscount));
    }

    private DetailSignatureSupport.CatalogItemRef catalogItemRef(SaleDetail detail) {
        return new DetailSignatureSupport.CatalogItemRef(
                detail.getMongoIdProduct(), detail.getMongoIdPresentation(), detail.getMongoIdBatch());
    }

    private DetailSignatureSupport.CatalogItemRef catalogItemRef(SaleDetailDTO detail) {
        return new DetailSignatureSupport.CatalogItemRef(
                detail.getMongoIdProduct(), detail.getMongoIdPresentation(), detail.getMongoIdBatch());
    }
}
