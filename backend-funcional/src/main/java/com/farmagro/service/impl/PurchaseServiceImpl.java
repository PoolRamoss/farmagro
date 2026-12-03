package com.farmagro.service.impl;

import com.farmagro.dto.PurchaseDTO;
import com.farmagro.model.sql.Purchase;
import com.farmagro.service.PurchaseService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Service
@RequiredArgsConstructor
public class PurchaseServiceImpl implements PurchaseService {

    private final PurchaseQueryService purchaseQueryService;
    private final PurchaseRequestValidator purchaseRequestValidator;
    private final PurchaseRegistration purchaseRegistration;
    private final PurchaseTransitionService purchaseTransitionService;

    @Override
    public Flux<PurchaseDTO> findAll(int page, int size) {
        return purchaseQueryService.findAll(page, size);
    }

    @Override
    public Flux<PurchaseDTO> findByStatus(String status, int page, int size) {
        return purchaseQueryService.findByStatus(status, page, size);
    }

    @Override
    public Flux<PurchaseDTO> findBySupplier(String mongoIdSupplier) {
        return purchaseQueryService.findBySupplier(mongoIdSupplier);
    }

    @Override
    public Mono<PurchaseDTO> findById(Integer id) {
        return purchaseQueryService.findById(id);
    }

    @Override
    @Transactional
    public Mono<PurchaseDTO> create(PurchaseDTO dto) {
        return purchaseRequestValidator.validateNew(dto).then(purchaseRegistration.register(dto));
    }

    @Override
    @Transactional
    public Mono<PurchaseDTO> update(Integer id, PurchaseDTO dto) {
        return purchaseQueryService.findPurchaseOrNotFound(id)
                .flatMap(entity -> purchaseRequestValidator.validateUpdate(entity, dto, id))
                .flatMap(entity -> purchaseTransitionService.applyUpdate(entity, dto))
                .flatMap(purchaseQueryService::toDTOWithDetails);
    }

    @Override
    @Transactional
    public Mono<PurchaseDTO> delete(Integer id) {
        return purchaseQueryService.findPurchaseOrNotFound(id)
                .flatMap(this::cancelPurchase)
                .flatMap(purchaseQueryService::toDTOWithDetails);
    }

    private Mono<Purchase> cancelPurchase(Purchase purchase) {
        return PurchaseStatusRules.validateCanCancel(purchase)
                .then(Mono.defer(() -> purchaseQueryService.loadPurchaseDetails(purchase)))
                .flatMap(details -> purchaseTransitionService.cancel(purchase, details));
    }

    @Override
    @Transactional
    public Mono<PurchaseDTO> restore(Integer id) {
        return purchaseQueryService.findPurchaseOrNotFound(id)
                .flatMap(this::restorePurchase)
                .flatMap(purchaseQueryService::toDTOWithDetails);
    }

    private Mono<Purchase> restorePurchase(Purchase purchase) {
        return PurchaseStatusRules.validateCanRestore(purchase)
                .then(Mono.defer(() -> purchaseTransitionService.restore(purchase)));
    }
}
