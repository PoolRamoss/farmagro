package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import com.farmagro.dto.ProductDTO;
import com.farmagro.repository.ProductRepository;
import com.farmagro.service.ProductExcelService;
import com.farmagro.service.ProductExportService;
import com.farmagro.service.ProductPdfService;
import com.farmagro.util.RecordStatusFilter;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductExportServiceImpl implements ProductExportService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final ProductExcelService productExcelService;
    private final ProductPdfService productPdfService;
    private final ProductImportTemplate productImportTemplate;

    @Override
    public Mono<byte[]> exportExcel() {
        return exportExcel(RecordStatusFilter.ALL);
    }

    @Override
    public Mono<byte[]> exportExcel(RecordStatusFilter filter) {
        return loadProducts(filter)
                .flatMap(products -> productExcelService.exportToExcel(products)
                        .onErrorMap(error -> ExportFailureSupport.exportFailure(
                                "Error al generar el Excel de productos", error)));
    }

    @Override
    public Mono<byte[]> exportPdf() {
        return exportPdf(RecordStatusFilter.ALL);
    }

    @Override
    public Mono<byte[]> exportPdf(RecordStatusFilter filter) {
        return loadProducts(filter)
                .flatMap(products -> productPdfService.exportToPdf(products)
                        .onErrorMap(error -> ExportFailureSupport.exportFailure(
                                "Error al generar el PDF de productos", error)));
    }

    @Override
    public Mono<byte[]> getExcelTemplate() {
        return productImportTemplate.generate();
    }

    private Mono<List<ProductDTO>> loadProducts(RecordStatusFilter filter) {
        return RecordStatusSourceSupport.select(filter, productRepository::findAll, productRepository::findByStatus)
                .map(productMapper::toDTO)
                .collectList();
    }
}
