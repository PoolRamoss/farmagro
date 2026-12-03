package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.PurchaseDTO;
import com.farmagro.model.sql.Purchase;
import com.farmagro.model.sql.PurchaseDetail;
import com.farmagro.repository.sql.PurchaseDetailRepository;
import com.farmagro.repository.sql.PurchaseRepository;
import com.farmagro.util.PaginationValidator;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;

@Component
@RequiredArgsConstructor
final class PurchaseQueryService {

    private final PurchaseRepository purchaseRepository;
    private final PurchaseDetailRepository purchaseDetailRepository;
    private final PurchaseMapper purchaseMapper;

    Flux<PurchaseDTO> findAll(int page, int size) {
        return purchaseRepository.findAllPaged(PaginationValidator.offset(page, size), size)
                .flatMapSequential(this::toDTOWithDetails);
    }

    Flux<PurchaseDTO> findByStatus(String status, int page, int size) {
        return purchaseRepository.findByStatusPaged(status, PaginationValidator.offset(page, size), size)
                .flatMapSequential(this::toDTOWithDetails);
    }

    Flux<PurchaseDTO> findBySupplier(String mongoIdSupplier) {
        return purchaseRepository.findByMongoIdSupplier(mongoIdSupplier)
                .flatMap(this::toDTOWithDetails);
    }

    Mono<PurchaseDTO> findById(Integer id) {
        return findPurchaseOrNotFound(id).flatMap(this::toDTOWithDetails);
    }

    Mono<Purchase> findPurchaseOrNotFound(Integer id) {
        return purchaseRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Compra no encontrada con id: " + id)));
    }

    Mono<List<PurchaseDetail>> loadPurchaseDetails(Purchase purchase) {
        return purchaseDetailRepository.findByPurchasesIdPurchase(purchase.getIdPurchase()).collectList();
    }

    Mono<PurchaseDTO> toDTOWithDetails(Purchase purchase) {
        return purchaseDetailRepository.findByPurchasesIdPurchase(purchase.getIdPurchase())
                .map(purchaseMapper::detailToDTO)
                .collectList()
                .map(details -> purchaseMapper.toDTO(purchase, details));
    }
}
