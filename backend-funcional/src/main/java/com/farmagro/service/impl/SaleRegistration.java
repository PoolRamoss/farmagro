package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import com.farmagro.dto.SaleDTO;
import com.farmagro.dto.SaleDetailDTO;
import com.farmagro.model.Person;
import com.farmagro.model.sql.Sale;
import com.farmagro.model.sql.SaleDetail;
import com.farmagro.repository.sql.SaleDetailRepository;
import com.farmagro.repository.sql.SaleRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.util.function.Tuple2;

import java.util.List;

@Component
@RequiredArgsConstructor
final class SaleRegistration {

    private static final int MAX_INVOICE_ATTEMPTS = 3;
    private static final int INITIAL_INVOICE_ATTEMPT = 1;

    private final SaleRepository saleRepository;
    private final SaleDetailRepository saleDetailRepository;
    private final SaleMapper saleMapper;
    private final SaleDetailValidator saleDetailValidator;
    private final SaleFinancialValidator saleFinancialValidator;
    private final SalePartyValidator salePartyValidator;
    private final SaleDeliveryCoordinator saleDeliveryCoordinator;
    private final SaleTransitionService saleTransitionService;
    private final InvoiceNumberAssigner invoiceNumberAssigner;

    Mono<SaleDTO> register(SaleDTO dto) {
        return SaleStatusRules.validateSaleStatus(dto)
                .then(performSaleValidations(dto))
                .then(salePartyValidator.validateCustomerAndSeller(dto))
                .flatMap(tuple -> createSaleEntity(dto, tuple))
                .flatMap(savedSale -> completeSaleCreation(savedSale, dto));
    }

    private Mono<Void> performSaleValidations(SaleDTO dto) {
        Mono<Void> uniqueInvoice = invoiceNumberAssigner.needsNumber(dto.getInvoiceNumber())
                ? Mono.empty() : invoiceNumberAssigner.validateUnique(dto.getInvoiceNumber(), null);
        return uniqueInvoice
                .then(saleDetailValidator.validate(dto.getDetails()))
                .then(saleFinancialValidator.validate(dto));
    }

    private Mono<Sale> createSaleEntity(SaleDTO dto, Tuple2<Person, Person> tuple) {
        Person customer = tuple.getT1();
        String voucherType = salePartyValidator.determineAndValidateVoucherType(customer, dto.getVoucherType());
        dto.setVoucherType(voucherType);
        if (!invoiceNumberAssigner.needsNumber(dto.getInvoiceNumber())) {
            return invoiceNumberAssigner.validateSeries(dto.getInvoiceNumber(), voucherType)
                    .then(Mono.defer(() -> saleRepository.save(saleMapper.toEntity(dto))));
        }
        return saveWithNextInvoiceNumber(dto, INITIAL_INVOICE_ATTEMPT);
    }

    // Concurrent sales may read the same correlative; the UNIQUE constraint rejects one, which retries.
    private Mono<Sale> saveWithNextInvoiceNumber(SaleDTO dto, int attempt) {
        return invoiceNumberAssigner.nextNumber(dto.getVoucherType())
                .flatMap(invoiceNumber -> {
                    dto.setInvoiceNumber(invoiceNumber);
                    return saleRepository.save(saleMapper.toEntity(dto));
                })
                .onErrorResume(error -> error instanceof DataIntegrityViolationException
                                && attempt < MAX_INVOICE_ATTEMPTS,
                        error -> saveWithNextInvoiceNumber(dto, attempt + 1));
    }

    // SQL work first and the Mongo stock change last, so any earlier failure leaves no inventory to undo.
    private Mono<SaleDTO> completeSaleCreation(Sale savedSale, SaleDTO dto) {
        return saveSaleDetails(savedSale, dto.getDetails())
                .flatMap(details -> saleDeliveryCoordinator.createRequested(savedSale, dto.getDelivery())
                        .thenReturn(details))
                .flatMap(details -> saleTransitionService.adjustStockForNewSale(dto.getDetails())
                        .then(Mono.fromCallable(() -> toDTOWithSavedDetails(savedSale, details))));
    }

    private Mono<List<SaleDetail>> saveSaleDetails(Sale savedSale, List<SaleDetailDTO> detailDTOs) {
        return Flux.fromIterable(detailDTOs)
                .map(detailDTO -> saleMapper.toDetailEntity(detailDTO, savedSale.getIdSale()))
                .concatMap(saleDetailRepository::save)
                .collectList();
    }

    private SaleDTO toDTOWithSavedDetails(Sale sale, List<SaleDetail> details) {
        return saleMapper.toDTO(sale, details.stream().map(saleMapper::toDetailDTO).toList());
    }
}
