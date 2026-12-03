package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.repository.PersonRepository;
import com.farmagro.service.PersonExcelService;
import com.farmagro.service.PersonPdfService;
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

class PersonExportStatusTest {

    private static final byte[] EXPORT_BYTES = {1, 2, 3};
    private static final RecordStatusFilter[] FILTERS = RecordStatusFilter.values();

    @Test
    @DisplayName("Person Excel export reads the records selected by the status filter")
    void excelShouldReadTheFilteredPersons() {
        for (RecordStatusFilter filter : FILTERS) {
            PersonRepository repository = mock(PersonRepository.class);
            when(repository.findAll()).thenReturn(Flux.empty());
            when(repository.findByStatus(any())).thenReturn(Flux.empty());
            PersonExcelService excelService = mock(PersonExcelService.class);
            when(excelService.exportToExcel(any())).thenReturn(Mono.just(EXPORT_BYTES));
            PersonExportServiceImpl service = new PersonExportServiceImpl(repository, new PersonMapper(),
                    excelService, mock(PersonPdfService.class), mock(PersonImportTemplate.class));

            StepVerifier.create(service.exportExcel(filter))
                    .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                    .expectComplete()
                    .verify();

            verifySelectedSource(repository, filter);
        }
    }

    @Test
    @DisplayName("Person PDF export reads the records selected by the status filter")
    void pdfShouldReadTheFilteredPersons() {
        for (RecordStatusFilter filter : FILTERS) {
            PersonRepository repository = mock(PersonRepository.class);
            when(repository.findAll()).thenReturn(Flux.empty());
            when(repository.findByStatus(any())).thenReturn(Flux.empty());
            PersonPdfService pdfService = mock(PersonPdfService.class);
            when(pdfService.exportToPdf(any())).thenReturn(Mono.just(EXPORT_BYTES));
            PersonExportServiceImpl service = new PersonExportServiceImpl(repository, new PersonMapper(),
                    mock(PersonExcelService.class), pdfService, mock(PersonImportTemplate.class));

            StepVerifier.create(service.exportPdf(filter))
                    .assertNext(bytes -> assertSame(EXPORT_BYTES, bytes))
                    .expectComplete()
                    .verify();

            verifySelectedSource(repository, filter);
        }
    }

    private void verifySelectedSource(PersonRepository repository, RecordStatusFilter filter) {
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
