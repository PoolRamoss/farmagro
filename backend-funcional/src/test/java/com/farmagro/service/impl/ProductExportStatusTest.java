package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.repository.ProductRepository;
import com.farmagro.service.ProductExcelService;
import com.farmagro.service.ProductPdfService;
import com.farmagro.util.RecordStatusFilter;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductExportStatusTest {

    private static final byte[] EXPORT_BYTES = {1, 2, 3};
    private static final RecordStatusFilter[] FILTERS = RecordStatusFilter.values();

    @Test
    @DisplayName("Product Excel export reads the records selected by the status filter")
    void excelShouldReadTheFilteredProducts() {
        for (RecordStatusFilter filter : FILTERS) {
            ProductRepository repository = mock(ProductRepository.class);
            when(repository.findAll()).thenReturn(Flux.empty());
            when(repository.findByStatus(any())).thenReturn(Flux.empty());
            ProductExcelService excelService = mock(ProductExcelService.class);
            when(excelService.exportToExcel(any())).thenReturn(Mono.just(EXPORT_BYTES));
            ProductExportServiceImpl service = new ProductExportServiceImpl(repository, new ProductMapper(),
                    excelService, mock(ProductPdfService.class), mock(ProductImportTemplate.class));

            StepVerifier.create(service.exportExcel(filter))
                    .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                    .expectComplete()
                    .verify();

            verifySelectedSource(repository, filter);
        }
    }

    @Test
    @DisplayName("Product PDF export reads the records selected by the status filter")
    void pdfShouldReadTheFilteredProducts() {
        for (RecordStatusFilter filter : FILTERS) {
            ProductRepository repository = mock(ProductRepository.class);
            when(repository.findAll()).thenReturn(Flux.empty());
            when(repository.findByStatus(any())).thenReturn(Flux.empty());
            ProductPdfService pdfService = mock(ProductPdfService.class);
            when(pdfService.exportToPdf(any())).thenReturn(Mono.just(EXPORT_BYTES));
            ProductExportServiceImpl service = new ProductExportServiceImpl(repository, new ProductMapper(),
                    mock(ProductExcelService.class), pdfService, mock(ProductImportTemplate.class));

            StepVerifier.create(service.exportPdf(filter))
                    .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                    .expectComplete()
                    .verify();

            verifySelectedSource(repository, filter);
        }
    }

    private void verifySelectedSource(ProductRepository repository, RecordStatusFilter filter) {
        switch (filter) {
            case ALL -> {
                verify(repository).findAll();
                verify(repository, never()).findByStatus(any());
            }
            case ACTIVE -> {
                verify(repository, never()).findAll();
                verify(repository).findByStatus(Boolean.TRUE);
            }
            case INACTIVE -> {
                verify(repository, never()).findAll();
                verify(repository).findByStatus(Boolean.FALSE);
            }
        }
    }
}
