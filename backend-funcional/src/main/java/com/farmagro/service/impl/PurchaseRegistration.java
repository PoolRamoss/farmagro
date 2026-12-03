package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import com.farmagro.dto.PurchaseDTO;
import com.farmagro.dto.PurchaseDetailDTO;
import com.farmagro.repository.sql.PurchaseDetailRepository;
import com.farmagro.repository.sql.PurchaseRepository;
import reactor.core.publisher.Mono;

import java.util.List;

@Component
@RequiredArgsConstructor
final class PurchaseRegistration {

    private final PurchaseRepository purchaseRepository;
    private final PurchaseDetailRepository purchaseDetailRepository;
    private final PurchaseMapper purchaseMapper;
    private final PurchaseBatchService purchaseBatchService;
    private final PurchaseInventoryService purchaseInventoryService;
    private final PurchaseQueryService purchaseQueryService;

    Mono<PurchaseDTO> register(PurchaseDTO dto) {
        return purchaseBatchService.createNewBatches(dto.getDetails())
                .flatMap(createdBatches -> saveCreatedPurchase(dto)
                        .onErrorResume(error -> purchaseBatchService.removeBatches(createdBatches)
                                .then(Mono.error(error))));
    }

    private Mono<PurchaseDTO> saveCreatedPurchase(PurchaseDTO dto) {
        return Mono.fromCallable(() -> purchaseMapper.toEntity(dto))
                .flatMap(purchaseRepository::save)
                .flatMap(saved -> saveDetails(saved.getIdPurchase(), dto.getDetails())
                        .then(purchaseInventoryService.adjustForCreatedPurchase(saved, dto.getDetails()))
                        .then(purchaseQueryService.toDTOWithDetails(saved)));
    }

    private Mono<Void> saveDetails(Integer purchaseId, List<PurchaseDetailDTO> details) {
        return purchaseDetailRepository.saveAll(details.stream()
                        .map(detail -> purchaseMapper.toDetailEntity(detail, purchaseId))
                        .toList())
                .then();
    }
}
