package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.repository.SupplierRepository;
import com.farmagro.service.SupplierExcelService;
import com.farmagro.service.SupplierPdfService;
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

class SupplierExportStatusTest {

    private static final byte[] EXPORT_BYTES = {1, 2, 3};
    private static final RecordStatusFilter[] FILTERS = RecordStatusFilter.values();

    @Test
    @DisplayName("Supplier Excel export reads the records selected by the status filter")
    void excelShouldReadTheFilteredSuppliers() {
        for (RecordStatusFilter filter : FILTERS) {
            SupplierRepository repository = mock(SupplierRepository.class);
            when(repository.findAll()).thenReturn(Flux.empty());
            when(repository.findByStatus(any())).thenReturn(Flux.empty());
            SupplierExcelService excelService = mock(SupplierExcelService.class);
            when(excelService.exportToExcel(any())).thenReturn(Mono.just(EXPORT_BYTES));
            SupplierExportServiceImpl service = new SupplierExportServiceImpl(repository, new SupplierMapper(),
                    excelService, mock(SupplierPdfService.class), mock(SupplierImportTemplate.class));

            StepVerifier.create(service.exportExcel(filter))
                    .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                    .expectComplete()
                    .verify();

            verifySelectedSource(repository, filter);
        }
    }

    @Test
    @DisplayName("Supplier PDF export reads the records selected by the status filter")
    void pdfShouldReadTheFilteredSuppliers() {
        for (RecordStatusFilter filter : FILTERS) {
            SupplierRepository repository = mock(SupplierRepository.class);
            when(repository.findAll()).thenReturn(Flux.empty());
            when(repository.findByStatus(any())).thenReturn(Flux.empty());
            SupplierPdfService pdfService = mock(SupplierPdfService.class);
            when(pdfService.exportToPdf(any())).thenReturn(Mono.just(EXPORT_BYTES));
            SupplierExportServiceImpl service = new SupplierExportServiceImpl(repository, new SupplierMapper(),
                    mock(SupplierExcelService.class), pdfService, mock(SupplierImportTemplate.class));

            StepVerifier.create(service.exportPdf(filter))
                    .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                    .expectComplete()
                    .verify();

            verifySelectedSource(repository, filter);
        }
    }

    private void verifySelectedSource(SupplierRepository repository, RecordStatusFilter filter) {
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
