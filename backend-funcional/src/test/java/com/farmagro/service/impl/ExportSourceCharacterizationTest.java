package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.repository.PersonRepository;
import com.farmagro.repository.ProductRepository;
import com.farmagro.repository.SupplierRepository;
import com.farmagro.service.PersonExcelService;
import com.farmagro.service.PersonPdfService;
import com.farmagro.service.ProductExcelService;
import com.farmagro.service.ProductPdfService;
import com.farmagro.service.SupplierExcelService;
import com.farmagro.service.SupplierPdfService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.time.Duration;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ExportSourceCharacterizationTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(30);
    private static final byte[] EXPORT_BYTES = {1, 2, 3};
    private static final int EXPECTED_READ_COUNT = 2;

    @Test
    @DisplayName("Product exports currently read every product through findAll")
    void productExportsShouldReadAllProducts() {
        ProductRepository repository = mock(ProductRepository.class);
        when(repository.findAll()).thenReturn(Flux.empty());
        ProductExcelService excelService = mock(ProductExcelService.class);
        when(excelService.exportToExcel(any())).thenReturn(Mono.just(EXPORT_BYTES));
        ProductPdfService pdfService = mock(ProductPdfService.class);
        when(pdfService.exportToPdf(any())).thenReturn(Mono.just(EXPORT_BYTES));
        ProductExportServiceImpl service = new ProductExportServiceImpl(repository, new ProductMapper(),
                excelService, pdfService, mock(ProductImportTemplate.class));

        assertBothFormatsReadTheSource(service::exportExcel, service::exportPdf);
        verify(repository, times(EXPECTED_READ_COUNT)).findAll();
        verify(repository, never()).findByStatus(any());
    }

    @Test
    @DisplayName("Supplier exports currently read every supplier through findAll")
    void supplierExportsShouldReadAllSuppliers() {
        SupplierRepository repository = mock(SupplierRepository.class);
        when(repository.findAll()).thenReturn(Flux.empty());
        SupplierExcelService excelService = mock(SupplierExcelService.class);
        when(excelService.exportToExcel(any())).thenReturn(Mono.just(EXPORT_BYTES));
        SupplierPdfService pdfService = mock(SupplierPdfService.class);
        when(pdfService.exportToPdf(any())).thenReturn(Mono.just(EXPORT_BYTES));
        SupplierExportServiceImpl service = new SupplierExportServiceImpl(repository, new SupplierMapper(),
                excelService, pdfService, mock(SupplierImportTemplate.class));

        assertBothFormatsReadTheSource(service::exportExcel, service::exportPdf);
        verify(repository, times(EXPECTED_READ_COUNT)).findAll();
        verify(repository, never()).findByStatus(any());
    }

    @Test
    @DisplayName("Person exports currently read every person through findAll")
    void personExportsShouldReadAllPersons() {
        PersonRepository repository = mock(PersonRepository.class);
        when(repository.findAll()).thenReturn(Flux.empty());
        PersonExcelService excelService = mock(PersonExcelService.class);
        when(excelService.exportToExcel(any())).thenReturn(Mono.just(EXPORT_BYTES));
        PersonPdfService pdfService = mock(PersonPdfService.class);
        when(pdfService.exportToPdf(any())).thenReturn(Mono.just(EXPORT_BYTES));
        PersonExportServiceImpl service = new PersonExportServiceImpl(repository, new PersonMapper(),
                excelService, pdfService, mock(PersonImportTemplate.class));

        assertBothFormatsReadTheSource(service::exportExcel, service::exportPdf);
        verify(repository, times(EXPECTED_READ_COUNT)).findAll();
        verify(repository, never()).findByStatus(any());
    }

    private void assertBothFormatsReadTheSource(Supplier<Mono<byte[]>> excel, Supplier<Mono<byte[]>> pdf) {
        StepVerifier.create(excel.get())
                .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                .expectComplete()
                .verify(TIMEOUT);
        StepVerifier.create(pdf.get())
                .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                .expectComplete()
                .verify(TIMEOUT);
    }
}
