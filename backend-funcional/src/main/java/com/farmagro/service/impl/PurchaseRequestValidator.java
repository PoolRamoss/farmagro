package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.PurchaseDTO;
import com.farmagro.dto.PurchaseDetailDTO;
import com.farmagro.model.sql.Purchase;
import com.farmagro.model.sql.PurchaseDetail;
import com.farmagro.repository.sql.PurchaseDetailRepository;
import com.farmagro.repository.sql.PurchaseRepository;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
final class PurchaseRequestValidator {

    private final PurchaseRepository purchaseRepository;
    private final PurchaseDetailRepository purchaseDetailRepository;
    private final PurchasePartyValidator purchasePartyValidator;
    private final PurchaseDetailValidator purchaseDetailValidator;
    private final PurchaseFinancialValidator purchaseFinancialValidator;

    Mono<Void> validateNew(PurchaseDTO dto) {
        return PurchaseStatusRules.validateInitialStatus(dto.getStatus())
                .then(validateDeliveryDate(dto))
                .then(purchasePartyValidator.validate(dto.getMongoIdSupplier(), dto.getMongoIdUser()))
                .then(purchaseDetailValidator.validate(dto.getDetails()))
                .then(purchaseFinancialValidator.validate(dto))
                .then(validateUniqueInvoice(dto.getInvoiceNumber(), null));
    }

    Mono<Purchase> validateUpdate(Purchase entity, PurchaseDTO dto, Integer id) {
        // Details are immutable: no catalog re-check, so deactivations cannot block reception.
        return PurchaseStatusRules.validateTransition(entity, dto.getStatus())
                .then(validateDeliveryDate(dto))
                .then(purchaseDetailValidator.requireDetails(dto.getDetails()))
                .then(Mono.defer(() -> purchaseFinancialValidator.validate(dto)))
                .then(Mono.defer(() -> validateUnchangedPurchaseDetails(dto, id)))
                .then(validateUniqueInvoice(dto.getInvoiceNumber(), id))
                .then(purchasePartyValidator.validateChanged(entity, dto.getMongoIdSupplier(), dto.getMongoIdUser()))
                .thenReturn(entity);
    }

    private Mono<Void> validateDeliveryDate(PurchaseDTO dto) {
        if (dto.getExpectedDeliveryDate() == null) {
            return Mono.empty();
        }
        LocalDateTime purchaseDate = dto.getPurchaseDate() != null ? dto.getPurchaseDate() : LocalDateTime.now();
        if (dto.getExpectedDeliveryDate().isBefore(purchaseDate)) {
            return Mono.error(new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La fecha de entrega prevista no puede ser anterior a la fecha de compra"));
        }
        return Mono.empty();
    }

    private Mono<Void> validateUniqueInvoice(String invoiceNumber, Integer excludeId) {
        Mono<Boolean> recordExists = (excludeId == null)
                ? purchaseRepository.existsByInvoiceNumber(invoiceNumber)
                : purchaseRepository.existsByInvoiceNumberAndIdPurchaseNot(invoiceNumber, excludeId);

        return recordExists.flatMap(exists -> exists
                ? Mono.error(new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Ya existe una compra con el comprobante " + invoiceNumber))
                : Mono.empty());
    }

    private Mono<Void> validateUnchangedPurchaseDetails(PurchaseDTO dto, Integer purchaseId) {
        return DetailSignatureSupport.validateUnchanged(
                purchaseDetailRepository.findByPurchasesIdPurchase(purchaseId),
                dto.getDetails().stream().map(this::purchaseDetailKey).toList(),
                this::purchaseDetailKey,
                "Los detalles de una compra existente no se pueden modificar; registre una compra nueva");
    }

    private String purchaseDetailKey(PurchaseDetail detail) {
        return DetailSignatureSupport.compose(new DetailSignatureSupport.DetailSignature(catalogItemRef(detail),
                detail.getQuantity(), detail.getUnitPrice(), detail.getSubtotal()));
    }

    private String purchaseDetailKey(PurchaseDetailDTO detail) {
        return DetailSignatureSupport.compose(new DetailSignatureSupport.DetailSignature(catalogItemRef(detail),
                detail.getQuantity(), detail.getUnitPrice(), detail.getSubtotal()));
    }

    private DetailSignatureSupport.CatalogItemRef catalogItemRef(PurchaseDetail detail) {
        return new DetailSignatureSupport.CatalogItemRef(
                detail.getMongoIdProduct(), detail.getMongoIdPresentation(), detail.getMongoIdBatch());
    }

    private DetailSignatureSupport.CatalogItemRef catalogItemRef(PurchaseDetailDTO detail) {
        return new DetailSignatureSupport.CatalogItemRef(
                detail.getMongoIdProduct(), detail.getMongoIdPresentation(), detail.getMongoIdBatch());
    }
}
