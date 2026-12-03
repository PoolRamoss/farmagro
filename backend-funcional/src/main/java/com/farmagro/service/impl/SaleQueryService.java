package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.SaleDTO;
import com.farmagro.dto.SaleDetailDTO;
import com.farmagro.model.sql.Sale;
import com.farmagro.repository.sql.SaleDetailRepository;
import com.farmagro.repository.sql.SaleRepository;
import com.farmagro.util.AppConstants;
import com.farmagro.util.PaginationValidator;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;

@Component
@RequiredArgsConstructor
final class SaleQueryService {

    private final SaleRepository saleRepository;
    private final SaleDetailRepository saleDetailRepository;
    private final SaleMapper saleMapper;

    Flux<SaleDTO> findAll() {
        return saleRepository.findAllPaged(AppConstants.DEFAULT_PAGE, AppConstants.DEFAULT_QUERY_LIMIT)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDTO> findAll(int page, int size) {
        int offset = PaginationValidator.offset(page, size);
        return saleRepository.findAllPaged(offset, size)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDTO> findByStatus(String status) {
        return saleRepository.findByStatus(status)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDTO> findByStatus(String status, int page, int size) {
        int offset = PaginationValidator.offset(page, size);
        return saleRepository.findByStatusPaged(status, offset, size)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDTO> findByCustomer(String mongoIdCustomer) {
        return saleRepository.findByMongoIdCustomer(mongoIdCustomer)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDTO> findByCustomer(String mongoIdCustomer, int page, int size) {
        int offset = PaginationValidator.offset(page, size);
        return saleRepository.findByCustomerPaged(mongoIdCustomer, offset, size)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDTO> findByUser(String mongoIdUser) {
        return saleRepository.findByMongoIdUser(mongoIdUser)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDTO> findByUser(String mongoIdUser, int page, int size) {
        int offset = PaginationValidator.offset(page, size);
        return saleRepository.findByUserPaged(mongoIdUser, offset, size)
                .flatMap(this::toDTOWithDetails);
    }

    Mono<SaleDTO> findById(Integer id) {
        return findSaleOrNotFound(id)
                .flatMap(this::toDTOWithDetails);
    }

    Flux<SaleDetailDTO> findDetailsBySaleId(Integer saleId) {
        return saleDetailRepository.findBySaleId(saleId)
                .map(saleMapper::toDetailDTO);
    }

    Mono<Sale> findSaleOrNotFound(Integer id) {
        return saleRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Venta no encontrada con id: " + id)));
    }

    Mono<List<SaleDetailDTO>> loadSaleDetails(Sale sale) {
        return saleDetailRepository.findBySaleId(sale.getIdSale())
                .map(saleMapper::toDetailDTO)
                .collectList();
    }

    Mono<SaleDTO> toDTOWithDetails(Sale sale) {
        return loadSaleDetails(sale)
                .map(details -> saleMapper.toDTO(sale, details));
    }
}
