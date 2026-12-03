package com.farmagro.service.impl;

import com.farmagro.dto.SaleDTO;
import com.farmagro.dto.SaleDetailDTO;
import com.farmagro.model.sql.Sale;
import com.farmagro.repository.sql.SaleRepository;
import com.farmagro.service.SaleService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.reactive.TransactionalOperator;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

import java.time.Duration;

@Service
@RequiredArgsConstructor
public class SaleServiceImpl implements SaleService {

    private static final int MAX_LOCK_RETRIES = 3;
    private static final Duration LOCK_RETRY_BACKOFF = Duration.ofMillis(50);

    private final SaleRepository saleRepository;
    private final SaleMapper saleMapper;
    private final SaleQueryService saleQueryService;
    private final SaleUpdateValidator saleUpdateValidator;
    private final SaleRegistration saleRegistration;
    private final SaleTransitionService saleTransitionService;
    private final SaleDeliveryCoordinator saleDeliveryCoordinator;
    private final TransactionalOperator transactionalOperator;


    @Override
    public Flux<SaleDTO> findAll() {
        return saleQueryService.findAll();
    }

    @Override
    public Flux<SaleDTO> findAll(int page, int size) {
        return saleQueryService.findAll(page, size);
    }

    public Flux<SaleDTO> findByStatus(String status) {
        return saleQueryService.findByStatus(status);
    }

    @Override
    public Flux<SaleDTO> findByStatus(String status, int page, int size) {
        return saleQueryService.findByStatus(status, page, size);
    }

    public Flux<SaleDTO> findByCustomer(String mongoIdCustomer) {
        return saleQueryService.findByCustomer(mongoIdCustomer);
    }

    @Override
    public Flux<SaleDTO> findByCustomer(String mongoIdCustomer, int page, int size) {
        return saleQueryService.findByCustomer(mongoIdCustomer, page, size);
    }

    public Flux<SaleDTO> findByUser(String mongoIdUser) {
        return saleQueryService.findByUser(mongoIdUser);
    }

    @Override
    public Flux<SaleDTO> findByUser(String mongoIdUser, int page, int size) {
        return saleQueryService.findByUser(mongoIdUser, page, size);
    }

    @Override
    public Mono<SaleDTO> findById(Integer id) {
        return saleQueryService.findById(id);
    }

    @Override
    public Flux<SaleDetailDTO> findDetailsBySaleId(Integer saleId) {
        return saleQueryService.findDetailsBySaleId(saleId);
    }


    @Override
    @Transactional
    public Mono<SaleDTO> update(Integer id, SaleDTO dto) {
        return saleQueryService.findSaleOrNotFound(id)
                .flatMap(entity -> saleUpdateValidator.validate(entity, dto, id))
                .flatMap(entity -> updateSaleFields(entity, dto))
                .flatMap(saleQueryService::toDTOWithDetails);
    }

    private Mono<Sale> updateSaleFields(Sale entity, SaleDTO dto) {
        saleMapper.applyUpdateFields(entity, dto);
        return saleRepository.save(entity);
    }


    // A deadlock victim is rolled back whole (Mongo stock goes last), so the sale retries in a new transaction.
    @Override
    public Mono<SaleDTO> create(SaleDTO dto) {
        String requestedInvoiceNumber = dto.getInvoiceNumber();
        return Mono.defer(() -> {
                    dto.setInvoiceNumber(requestedInvoiceNumber);
                    return transactionalOperator.transactional(saleRegistration.register(dto));
                })
                .retryWhen(Retry.backoff(MAX_LOCK_RETRIES, LOCK_RETRY_BACKOFF)
                        .filter(PessimisticLockingFailureException.class::isInstance)
                        .onRetryExhaustedThrow((spec, signal) -> signal.failure()));
    }

    @Override
    @Transactional
    public Mono<SaleDTO> cancel(Integer id) {
        return saleQueryService.findSaleOrNotFound(id)
                .flatMap(this::cancelSale)
                .flatMap(saleQueryService::toDTOWithDetails);
    }

    // A delivered sale is final; its open deliveries share the transaction so none outlives the sale.
    private Mono<Sale> cancelSale(Sale sale) {
        return SaleStatusRules.validateCanCancel(sale)
                .then(saleDeliveryCoordinator.findBySale(sale.getIdSale()))
                .flatMap(deliveries -> saleDeliveryCoordinator.validateNotDelivered(deliveries)
                        .then(saleQueryService.loadSaleDetails(sale))
                        .flatMap(details -> saleTransitionService.cancel(sale, details))
                        .flatMap(cancelledSale -> saleDeliveryCoordinator.cancelOpen(deliveries).thenReturn(cancelledSale)));
    }


    @Override
    @Transactional
    public Mono<SaleDTO> restore(Integer id) {
        return saleQueryService.findSaleOrNotFound(id)
                .flatMap(this::restoreSale)
                .flatMap(saleQueryService::toDTOWithDetails);
    }

    private Mono<Sale> restoreSale(Sale sale) {
        return SaleStatusRules.validateCanRestore(sale)
                .then(saleQueryService.loadSaleDetails(sale))
                .flatMap(details -> saleTransitionService.restore(sale, details));
    }


    @Override
    public Mono<SaleDTO> pay(Integer id) {
        return saleQueryService.findSaleOrNotFound(id)
                .flatMap(this::paySale)
                .flatMap(saleQueryService::toDTOWithDetails);
    }

    private Mono<Sale> paySale(Sale sale) {
        return SaleStatusRules.validateCanPay(sale).then(Mono.defer(() -> saleTransitionService.markPaid(sale)));
    }
}
