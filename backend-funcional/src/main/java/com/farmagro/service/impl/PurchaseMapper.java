package com.farmagro.service.impl;

import com.farmagro.dto.PurchaseDTO;
import com.farmagro.dto.PurchaseDetailDTO;
import com.farmagro.model.sql.Purchase;
import com.farmagro.model.sql.PurchaseDetail;
import com.farmagro.util.AppConstants;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
final class PurchaseMapper {

    PurchaseDTO toDTO(Purchase purchase, List<PurchaseDetailDTO> details) {
        return PurchaseDTO.builder()
                .idPurchase(purchase.getIdPurchase())
                .purchaseDate(purchase.getPurchaseDate())
                .invoiceNumber(purchase.getInvoiceNumber())
                .expectedDeliveryDate(purchase.getExpectedDeliveryDate())
                .subtotal(purchase.getSubtotal())
                .igv(purchase.getIgv())
                .total(purchase.getTotal())
                .status(purchase.getStatus())
                .notes(purchase.getNotes())
                .mongoIdSupplier(purchase.getMongoIdSupplier())
                .mongoIdUser(purchase.getMongoIdUser())
                .createdAt(purchase.getCreatedAt())
                .updatedAt(purchase.getUpdatedAt())
                .deletedAt(purchase.getDeletedAt())
                .restoredAt(purchase.getRestoredAt())
                .details(details)
                .build();
    }

    Purchase toEntity(PurchaseDTO dto) {
        return Purchase.builder()
                .invoiceNumber(dto.getInvoiceNumber())
                .purchaseDate(dto.getPurchaseDate() != null ? dto.getPurchaseDate() : LocalDateTime.now())
                .expectedDeliveryDate(dto.getExpectedDeliveryDate())
                .subtotal(dto.getSubtotal())
                .igv(dto.getIgv())
                .total(dto.getTotal())
                .status(dto.getStatus() != null ? dto.getStatus() : AppConstants.STATUS_PENDING)
                .notes(dto.getNotes())
                .mongoIdSupplier(dto.getMongoIdSupplier())
                .mongoIdUser(dto.getMongoIdUser())
                .createdAt(LocalDateTime.now())
                .build();
    }

    void applyUpdateFields(Purchase purchase, PurchaseDTO dto) {
        purchase.setInvoiceNumber(dto.getInvoiceNumber());
        purchase.setExpectedDeliveryDate(dto.getExpectedDeliveryDate());
        purchase.setSubtotal(dto.getSubtotal());
        purchase.setIgv(dto.getIgv());
        purchase.setTotal(dto.getTotal());
        if (dto.getStatus() != null) {
            purchase.setStatus(dto.getStatus());
        }
        purchase.setNotes(dto.getNotes());
        purchase.setMongoIdSupplier(dto.getMongoIdSupplier());
        purchase.setMongoIdUser(dto.getMongoIdUser());
        purchase.setUpdatedAt(LocalDateTime.now());
    }

    PurchaseDetail toDetailEntity(PurchaseDetailDTO detail, Integer purchaseId) {
        return PurchaseDetail.builder()
                .quantity(detail.getQuantity())
                .unitPrice(detail.getUnitPrice())
                .subtotal(detail.getSubtotal())
                .purchasesIdPurchase(purchaseId)
                .mongoIdProduct(detail.getMongoIdProduct())
                .mongoIdPresentation(detail.getMongoIdPresentation())
                .mongoIdBatch(detail.getMongoIdBatch())
                .build();
    }

    PurchaseDetailDTO detailToDTO(PurchaseDetail detail) {
        return PurchaseDetailDTO.builder()
                .idPurchaseDetails(detail.getIdPurchaseDetails())
                .quantity(detail.getQuantity())
                .unitPrice(detail.getUnitPrice())
                .subtotal(detail.getSubtotal())
                .purchasesIdPurchase(detail.getPurchasesIdPurchase())
                .mongoIdProduct(detail.getMongoIdProduct())
                .mongoIdPresentation(detail.getMongoIdPresentation())
                .mongoIdBatch(detail.getMongoIdBatch())
                .build();
    }
}
