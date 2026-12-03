package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExportFailureMessagesTest {

    private static final String DETAIL = "poi internal detail";

    private final IllegalStateException cause = new IllegalStateException(DETAIL);

    @Test
    @DisplayName("Supplier Excel export failure answers 500 with a stable message and keeps the cause")
    void supplierExcelFailureShouldHideTechnicalDetail() {
        SupplierExportServiceImpl service = supplierService();

        verifyFailure(service.exportExcel(), "Error al generar el archivo Excel", cause);
    }

    @Test
    @DisplayName("Supplier PDF export failure answers 500 with a stable message and keeps the cause")
    void supplierPdfFailureShouldHideTechnicalDetail() {
        SupplierExportServiceImpl service = supplierService();

        verifyFailure(service.exportPdf(), "Error al generar el archivo PDF", cause);
    }

    @Test
    @DisplayName("Person Excel export failure answers 500 with a stable message and keeps the cause")
    void personExcelFailureShouldHideTechnicalDetail() {
        PersonExportServiceImpl service = personService(cause);

        verifyFailure(service.exportExcel(), "Error al generar el archivo Excel", cause);
    }

    @Test
    @DisplayName("Person PDF export failure answers 500 with a stable message and keeps the cause")
    void personPdfFailureShouldHideTechnicalDetail() {
        PersonExportServiceImpl service = personService(cause);

        verifyFailure(service.exportPdf(), "Error al generar el archivo PDF", cause);
    }

    @Test
    @DisplayName("Product Excel export failure answers 500 with a stable message and keeps the cause")
    void productExcelFailureShouldHideTechnicalDetailAndKeepCause() {
        ProductExportServiceImpl service = productService();

        verifyFailure(service.exportExcel(), "Error al generar el Excel de productos", cause);
    }

    @Test
    @DisplayName("Product PDF export failure answers 500 with a stable message and keeps the cause")
    void productPdfFailureShouldHideTechnicalDetailAndKeepCause() {
        ProductExportServiceImpl service = productService();

        verifyFailure(service.exportPdf(), "Error al generar el PDF de productos", cause);
    }

    @Test
    @DisplayName("Export failure without a cause message does not append null to the response message")
    void failureWithoutCauseMessageShouldNotAppendNull() {
        IllegalStateException silentCause = new IllegalStateException();
        PersonExportServiceImpl service = personService(silentCause);

        StepVerifier.create(service.exportExcel())
                .expectErrorSatisfies(error -> {
                    ResponseStatusException exception = (ResponseStatusException) error;
                    assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, exception.getStatusCode());
                    assertEquals("Error al generar el archivo Excel", exception.getReason());
                    assertSame(silentCause, exception.getCause());
                })
                .verify();
    }

    private void verifyFailure(Mono<byte[]> result, String expectedReason, Throwable expectedCause) {
        StepVerifier.create(result)
                .expectErrorSatisfies(error -> {
                    assertTrue(error instanceof ResponseStatusException);
                    ResponseStatusException exception = (ResponseStatusException) error;
                    assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, exception.getStatusCode());
                    assertEquals(expectedReason, exception.getReason());
                    assertFalse(exception.getReason().contains(DETAIL));
                    assertSame(expectedCause, exception.getCause());
                })
                .verify();
    }

    private SupplierExportServiceImpl supplierService() {
        SupplierRepository repository = mock(SupplierRepository.class);
        when(repository.findAll()).thenReturn(Flux.empty());
        SupplierExcelService excelService = mock(SupplierExcelService.class);
        when(excelService.exportToExcel(any())).thenReturn(Mono.error(cause));
        SupplierPdfService pdfService = mock(SupplierPdfService.class);
        when(pdfService.exportToPdf(any())).thenReturn(Mono.error(cause));
        return new SupplierExportServiceImpl(repository, new SupplierMapper(), excelService, pdfService,
                mock(SupplierImportTemplate.class));
    }

    private PersonExportServiceImpl personService(Throwable failure) {
        PersonRepository repository = mock(PersonRepository.class);
        when(repository.findAll()).thenReturn(Flux.empty());
        PersonExcelService excelService = mock(PersonExcelService.class);
        when(excelService.exportToExcel(any())).thenReturn(Mono.error(failure));
        PersonPdfService pdfService = mock(PersonPdfService.class);
        when(pdfService.exportToPdf(any())).thenReturn(Mono.error(failure));
        return new PersonExportServiceImpl(repository, new PersonMapper(), excelService, pdfService,
                mock(PersonImportTemplate.class));
    }

    private ProductExportServiceImpl productService() {
        ProductRepository repository = mock(ProductRepository.class);
        when(repository.findAll()).thenReturn(Flux.empty());
        ProductExcelService excelService = mock(ProductExcelService.class);
        when(excelService.exportToExcel(any())).thenReturn(Mono.error(cause));
        ProductPdfService pdfService = mock(ProductPdfService.class);
        when(pdfService.exportToPdf(any())).thenReturn(Mono.error(cause));
        return new ProductExportServiceImpl(repository, new ProductMapper(), excelService, pdfService,
                mock(ProductImportTemplate.class));
    }
}
